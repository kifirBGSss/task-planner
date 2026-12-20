param([switch]$Stop)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

function Test-DockerReady {
    $ErrorActionPreference = 'Continue'
    docker.exe info --format '{{.ServerVersion}}' *> $null
    return $LASTEXITCODE -eq 0
}

function Invoke-Compose {
    $ErrorActionPreference = 'Continue'
    $result = docker.exe compose @args 2>&1
    if ($LASTEXITCODE) {
        if ("$result" -match 'port is already allocated|ports are not available|address already in use') {
            throw 'Порт оказался занят. Запустите start.bat ещё раз.'
        }
        if ("$result" -match 'failed to resolve|failed to fetch|failed to pull|network is unreachable|TLS handshake') {
            throw 'Docker не смог скачать образ. Проверьте подключение к интернету.'
        }
        throw $step
    }
    $result | Where-Object { $_ -is [string] }
}

function Initialize-Settings {
    $file = Join-Path $PWD '.env'
    $text = if (Test-Path -LiteralPath $file) { [IO.File]::ReadAllText($file) } else { '' }
    if ($env:POSTGRES_PASSWORD -or $text -match '(?m)^[ \t]*POSTGRES_PASSWORD[ \t]*=[ \t]*[^\s#]') { return }

    $bytes = New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $password = [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    $text = $text -replace '(?m)^[ \t]*POSTGRES_PASSWORD[ \t]*=.*$', ''
    if ($text) { $text = $text.TrimEnd() + "`n" }
    [IO.File]::WriteAllText($file, $text + "POSTGRES_PASSWORD=$password`n", [Text.UTF8Encoding]::new($false))
}

function Connect-Database {
    $ErrorActionPreference = 'Continue'
    $check = 'PGPASSWORD=$POSTGRES_PASSWORD psql -X -w -h db -U task_planner -d task_planner -Atqc ''SELECT 1'''
    $login = docker.exe compose exec -T db sh -c $check 2>&1
    if (!$LASTEXITCODE) { return }
    if ("$login" -notmatch 'password authentication failed for user "task_planner"') { throw $step }

    # При повторной распаковке .env новый, а в томе PostgreSQL остаётся старый пароль.
    $reset = '{ printenv POSTGRES_PASSWORD; printenv POSTGRES_PASSWORD; } | psql -X -w -U task_planner -d task_planner -v ON_ERROR_STOP=1 -c ''\password task_planner'''
    Invoke-Compose exec -T db sh -c $reset | Out-Null
    Invoke-Compose exec -T db sh -c $check | Out-Null
}

function Find-WebPort([int]$port) {
    $ErrorActionPreference = 'Continue'
    $current = docker.exe compose port web 80 2>$null
    if ($LASTEXITCODE -eq 0 -and $current -match ':(\d+)$') { return [int]$Matches[1] }
    while ($port -le 65535) {
        $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $port)
        try {
            $listener.ExclusiveAddressUse = $true
            $listener.Start()
            return $listener.LocalEndpoint.Port
        } catch [Net.Sockets.SocketException] {
            $port++
        } finally {
            $listener.Stop()
        }
    }
    throw 'Нет свободного порта. Измените APP_PORT в .env.'
}

try {
    Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
    $desktop = @(
        "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe"
        "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe"
    ) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    if ($desktop) { $env:Path += ';' + (Join-Path (Split-Path $desktop) 'resources\bin') }
    if (!(Get-Command docker.exe -ErrorAction SilentlyContinue)) {
        throw 'Docker не найден. Установите Docker Desktop с https://www.docker.com/products/docker-desktop/'
    }
    if (!(Test-DockerReady)) {
        if ($Stop) { throw 'Docker недоступен. Проверьте Docker Desktop.' }
        if (!$desktop) { throw 'Запустите Docker Desktop и повторите попытку.' }
        if (!(Get-Process -Name 'Docker Desktop' -ErrorAction SilentlyContinue)) {
            Start-Process -FilePath $desktop -WindowStyle Hidden
        }
        $deadline = (Get-Date).AddMinutes(2)
        do {
            if ((Get-Date) -ge $deadline) { throw 'Docker не запустился за 2 минуты. Проверьте Docker Desktop и WSL 2.' }
            Start-Sleep -Seconds 2
        } until (Test-DockerReady)
    }

    $step = 'Docker Compose недоступен. Обновите Docker Desktop.'
    Invoke-Compose version | Out-Null
    if ($Stop) {
        $step = 'Не удалось остановить планер. Проверьте Docker Desktop и файл .env.'
        Invoke-Compose stop | Out-Null
        exit 0
    }

    Initialize-Settings
    $step = 'Не удалось прочитать настройки. Проверьте compose.yaml, APP_PORT и POSTGRES_PASSWORD в .env.'
    $config = ((Invoke-Compose config --format json) -join "`n") | ConvertFrom-Json
    $env:APP_PORT = Find-WebPort $config.services.web.ports[0].published

    $step = 'Не запустилась PostgreSQL. Проверьте контейнер db и свободное место на диске.'
    Invoke-Compose up -d --wait --wait-timeout 90 db | Out-Null
    $step = 'Не удалось подключиться к PostgreSQL. Проверьте пароль в .env и контейнер db.'
    Connect-Database

    $step = 'Не удалось собрать приложение. Проверьте интернет и файлы проекта.'
    Invoke-Compose build | Out-Null
    $step = 'Не запустился сервер Express. Проверьте подключение к базе и наличие таблицы tasks.'
    Invoke-Compose up -d --wait --wait-timeout 90 api | Out-Null
    $step = 'Не запустился Nginx. Проверьте контейнер web и порт сайта.'
    Invoke-Compose up -d --wait --wait-timeout 90 web | Out-Null

    $url = "http://127.0.0.1:$env:APP_PORT/"
    $step = 'Не удалось открыть страницу планера. Проверьте Nginx.'
    $page = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 10
    if ($page.Content -notmatch 'id="root"') { throw $step }
    $step = 'Сайт открылся, но список задач недоступен. Проверьте API и базу.'
    $tasks = Invoke-WebRequest -UseBasicParsing -Uri "$($url)tasks" -TimeoutSec 10
    if ($tasks.Content -notmatch '^\s*\[') { throw $step }
    Write-Output $url
} catch {
    $message = if ($_.Exception -is [Net.WebException]) { $step } else { $_.Exception.Message }
    Write-Host "Ошибка: $message"
    exit 1
}
