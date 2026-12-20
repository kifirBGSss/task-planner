# Планер задач

Здесь можно вести список задач и отмечать, что уже сделано. Поиск работает по названию и описанию, а фильтры помогают быстро найти новые, начатые или готовые задачи.

На GitHub нажмите **Code - Download ZIP** и распакуйте архив. Все команды ниже выполняйте в папке с `compose.yaml`. Node.js и PostgreSQL запустятся в Docker.

## Запуск на Windows

1. Установите и запустите [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/).
2. Дважды щёлкните по `start.bat`. В первый раз придётся подождать, пока Docker скачает образы и соберёт планер.
3. Скопируйте адрес из окна в браузер. Если порт `8080` уже занят, скрипт сам найдёт свободный.

Чтобы остановить планер, запустите `stop.bat`. При следующем запуске задачи останутся на месте.

Пароль базы хранится в `.env`. Если распаковать архив ещё раз на том же компьютере, обе копии по умолчанию будут работать с одной базой. При несовпадении паролей `start.bat` поменяет пароль в PostgreSQL на тот, что указан в текущей папке.

## Запуск на Linux

Понадобятся [Docker Engine](https://docs.docker.com/engine/install/) и [Docker Compose](https://docs.docker.com/compose/install/linux/). Откройте терминал в папке проекта.

**При первом запуске** создайте файл настроек. Если файл `.env` уже есть, команда оставит его без изменений.

```bash
test -f .env || cp .env.example .env
```

Откройте `.env` в текстовом редакторе и впишите свой пароль после `POSTGRES_PASSWORD=`. Если база уже есть, используйте её прежний пароль. Сохраните файл.

Запустите планер и проверьте состояние контейнеров.

```bash
docker compose up -d --build --wait
docker compose ps
```

Когда у `db`, `api` и `web` появится статус `healthy`, откройте [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Если порт занят, укажите в `.env` свободный порт, например `APP_PORT=8081`, повторите запуск и откройте `http://127.0.0.1:8081/`.

Остановить планер можно командой `docker compose stop`. Для повторного запуска достаточно `docker compose up -d --wait`.

На macOS запустите Docker Desktop и выполните те же команды в терминале.

## Как выгрузить задачи через Python

Если хотите получить CSV из терминала, установите Python 3.11 или новее и запустите планер.

Выполните команду.

**Windows (PowerShell)**

```powershell
.\.venv\Scripts\python.exe .\scripts\export_tasks.py
```

**Linux и macOS**

```bash
.venv/bin/python scripts/export_tasks.py
```

Скрипт читает задачи напрямую из PostgreSQL в Docker и сохраняет `tasks.csv` в папке проекта.

Для PostgreSQL вне Docker скопируйте `backend/.env.example` в `backend/.env`, укажите настройки своей базы и запустите скрипт с параметром `--local`.

## Файлы проекта

<table border="1" cellspacing="0" cellpadding="6" rules="all" frame="box">
  <thead>
    <tr><th>Файл</th><th>Что делает</th></tr>
  </thead>
  <tbody>
    <tr><td><a href="README.md"><code>README.md</code></a></td><td>Объясняет, как запустить планер и проверить его работу.</td></tr>
    <tr><td><a href="start.bat"><code>start.bat</code></a></td><td>Запускает планер на Windows и оставляет адрес сайта в окне.</td></tr>
    <tr><td><a href="stop.bat"><code>stop.bat</code></a></td><td>Останавливает контейнеры на Windows. Задачи остаются в базе.</td></tr>
    <tr><td><a href="compose.yaml"><code>compose.yaml</code></a></td><td>Связывает сайт, сервер и PostgreSQL. Задаёт порты и место для хранения базы.</td></tr>
    <tr><td><a href=".env.example"><code>.env.example</code></a></td><td>Показывает, где указать пароль базы, адрес и порт сайта.</td></tr>
    <tr><td><a href=".gitignore"><code>.gitignore</code></a></td><td>Исключает из Git локальные настройки, зависимости и выгруженный CSV.</td></tr>
    <tr><td><a href="database/schema.sql"><code>database/schema.sql</code></a></td><td>Создаёт таблицу задач и задаёт начальный статус «Новая».</td></tr>
    <tr><td><a href="backend/index.js"><code>backend/index.js</code></a></td><td>Запускает Express, подключает маршруты задач и проверяет доступность базы по <code>/health</code>.</td></tr>
    <tr><td><a href="backend/db.js"><code>backend/db.js</code></a></td><td>Открывает соединения с PostgreSQL и повторно использует их для запросов.</td></tr>
    <tr><td><a href="backend/routes/tasks.js"><code>backend/routes/tasks.js</code></a></td><td>Проверяет данные и выполняет запросы на создание, чтение, смену статуса и удаление задач.</td></tr>
    <tr><td><a href="backend/.env.example"><code>backend/.env.example</code></a></td><td>Показывает настройки подключения к PostgreSQL для запуска сервера вне Docker.</td></tr>
    <tr><td><a href="backend/package.json"><code>backend/package.json</code></a></td><td>Перечисляет зависимости сервера и задаёт команду его запуска.</td></tr>
    <tr><td><a href="backend/package-lock.json"><code>backend/package-lock.json</code></a></td><td>Фиксирует точные версии пакетов сервера.</td></tr>
    <tr><td><a href="backend/Dockerfile"><code>backend/Dockerfile</code></a></td><td>Собирает образ сервера и запускает его через Node.js.</td></tr>
    <tr><td><a href="backend/.dockerignore"><code>backend/.dockerignore</code></a></td><td>Исключает локальные настройки, установленные пакеты и логи npm из сборки сервера.</td></tr>
    <tr><td><a href="frontend/index.html"><code>frontend/index.html</code></a></td><td>Задаёт заголовок вкладки и содержит элемент, в котором React показывает планер.</td></tr>
    <tr><td><a href="frontend/src/main.jsx"><code>frontend/src/main.jsx</code></a></td><td>Подключает стили и выводит компонент <code>App</code> на страницу.</td></tr>
    <tr><td><a href="frontend/src/App.jsx"><code>frontend/src/App.jsx</code></a></td><td>Показывает форму и список задач. Здесь работают поиск, фильтры и смена статуса.</td></tr>
    <tr><td><a href="frontend/src/api.js"><code>frontend/src/api.js</code></a></td><td>Отправляет запросы серверу и читает ответы.</td></tr>
    <tr><td><a href="frontend/src/csv.js"><code>frontend/src/csv.js</code></a></td><td>Собирает CSV из списка задач и запускает скачивание в браузере.</td></tr>
    <tr><td><a href="frontend/src/styles.css"><code>frontend/src/styles.css</code></a></td><td>Задаёт внешний вид формы, таблицы и кнопок на компьютере и телефоне.</td></tr>
    <tr><td><a href="frontend/src/tokens.css"><code>frontend/src/tokens.css</code></a></td><td>Хранит общие цвета, шрифты, размеры и отступы.</td></tr>
    <tr><td><a href="frontend/vite.config.js"><code>frontend/vite.config.js</code></a></td><td>Настраивает Vite и перенаправляет запросы к задачам на сервер при разработке.</td></tr>
    <tr><td><a href="frontend/nginx.conf"><code>frontend/nginx.conf</code></a></td><td>Настраивает Nginx для раздачи сайта и передачи запросов <code>/tasks</code> в Express.</td></tr>
    <tr><td><a href="frontend/package.json"><code>frontend/package.json</code></a></td><td>Перечисляет зависимости интерфейса и команды для разработки и сборки.</td></tr>
    <tr><td><a href="frontend/package-lock.json"><code>frontend/package-lock.json</code></a></td><td>Фиксирует точные версии пакетов интерфейса.</td></tr>
    <tr><td><a href="frontend/Dockerfile"><code>frontend/Dockerfile</code></a></td><td>Собирает интерфейс и копирует готовые файлы в образ Nginx.</td></tr>
    <tr><td><a href="frontend/.dockerignore"><code>frontend/.dockerignore</code></a></td><td>Исключает из сборки интерфейса локальные настройки, зависимости и папку <code>dist</code>.</td></tr>
    <tr><td><a href="scripts/start.ps1"><code>scripts/start.ps1</code></a></td><td>Проверяет Docker, настраивает пароль базы, ищет свободный порт и управляет контейнерами.</td></tr>
    <tr><td><a href="scripts/export_tasks.py"><code>scripts/export_tasks.py</code></a></td><td>Читает все задачи из PostgreSQL и записывает их в CSV.</td></tr>
    <tr><td><a href="scripts/requirements.txt"><code>scripts/requirements.txt</code></a></td><td>Перечисляет библиотеки Python для подключения к базе и чтения настроек.</td></tr>
    <tr><td><a href="tests/check_docker.py"><code>tests/check_docker.py</code></a></td><td>В отдельной копии на Windows проверяет сохранность задач после потери <code>.env</code> и выгрузку CSV при остановленном API.</td></tr>
  </tbody>
</table>
