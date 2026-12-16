# Планер задач

Можно добавлять задачи, менять их статус, удалять и скачивать список в CSV.

## Как начать

На GitHub нажмите **Code → Download ZIP** и распакуйте архив. Запустите Docker Desktop, откройте PowerShell в папке проекта и выполните команду.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start.ps1
```

Откройте [Планер задач](http://127.0.0.1:8080/). Скрипт создаст `.env` со случайным паролем при первом запуске. Если у существующей базы другой пароль, скрипт обновит его и сохранит задачи.

Если порт занят, добавьте в `.env` строку `APP_PORT=8081` и запустите скрипт снова. Команда `docker compose down` останавливает приложение. Задачи сохраняются до следующего запуска.

### С телефона или другого компьютера

Подключите оба устройства к одной доверенной сети Wi-Fi или Ethernet. На компьютере с Docker запустите планер с флагом `-Lan` и откройте на втором устройстве адрес, который скрипт покажет для Ethernet или Wi-Fi.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\start.ps1 -Lan
```

С телефона достаточно браузера. Все устройства, которые открывают этот адрес, работают с одним списком задач. У копии, запущенной на другом компьютере, свой список.

### macOS и Linux

Скопируйте `.env.example` в `.env`, заполните `POSTGRES_PASSWORD` и выполните `docker compose up --build --wait`. Для доступа в той же сети задайте `APP_HOST=0.0.0.0`.

## Пример работы

1. Добавьте задачу «Подготовить отчёт» и, если нужно, описание.
2. Выберите «В работе», а после выполнения — «Готово». После обновления страницы статус сохранится.
3. Нажмите «Скачать CSV», чтобы получить список в файле `tasks.csv`.
4. Нажмите «Удалить» и подтвердите действие, если задача больше не нужна.

## Локальный запуск без Docker

В PostgreSQL создайте базу `task_manager` и выполните в ней `database/schema.sql`. Скопируйте `backend/.env.example` в `backend/.env` и укажите данные подключения. Запустите сервер и интерфейс в двух терминалах.

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix backend start
```

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run dev
```

Адрес интерфейса покажет Vite. Для выгрузки из той же базы можно запустить скрипт Python.

```powershell
py -3.15 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r scripts/requirements.txt
.\.venv\Scripts\python.exe scripts/export_tasks.py
```
