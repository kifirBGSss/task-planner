import argparse
import csv
import os
import subprocess
from datetime import UTC
from pathlib import Path
from tempfile import NamedTemporaryFile

try:
    import psycopg
    from dotenv import load_dotenv
except ImportError:
    raise SystemExit('Установите зависимости: python -m pip install -r scripts/requirements.txt')

ROOT = Path(__file__).resolve().parents[1]
QUERY = 'SELECT id, title, description, status, created_at FROM tasks ORDER BY id'


def connection_settings(local):
    load_dotenv(ROOT / ('backend/.env' if local else '.env'), encoding='utf-8-sig', interpolate=False)
    if local:
        return {}  # psycopg читает PGHOST, PGPORT и остальные параметры из окружения.

    try:
        address = subprocess.check_output(
            ['docker', 'compose', 'port', 'db', '5432'], cwd=ROOT,
            text=True, stderr=subprocess.PIPE, timeout=15
        )
        port = int(address.strip().rsplit(':', 1)[-1])
    except (OSError, ValueError, subprocess.SubprocessError):
        raise SystemExit('Порт PostgreSQL недоступен. Запустите планер через start.bat.')

    if not os.getenv('POSTGRES_PASSWORD'):
        raise SystemExit('Укажите POSTGRES_PASSWORD в .env или запустите start.bat.')
    return dict(host='127.0.0.1', port=port, dbname='task_planner',
                user='task_planner', password=os.environ['POSTGRES_PASSWORD'])


def export_tasks(path, local=False):
    settings = connection_settings(local)
    temp = None
    try:
        with psycopg.connect(connect_timeout=5, **settings) as db, db.execute(QUERY) as rows:
            with NamedTemporaryFile('w', dir=path.parent, encoding='utf-8-sig',
                                    newline='', delete=False) as file:
                temp = Path(file.name)
                writer = csv.writer(file)
                writer.writerow([column.name for column in rows.description])
                for task_id, title, description, status, created_at in rows:
                    date = created_at.astimezone(UTC).isoformat(timespec='milliseconds')
                    writer.writerow([task_id, title, description, status, date.replace('+00:00', 'Z')])
        temp.replace(path)
    finally:
        if temp:
            temp.unlink(missing_ok=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Выгрузка задач из PostgreSQL в Docker в CSV')
    parser.add_argument('--local', action='store_true', help='Читать локальную PostgreSQL из backend/.env')
    parser.add_argument('--output', type=Path, default=ROOT / 'tasks.csv')
    args = parser.parse_args()
    try:
        export_tasks(args.output, args.local)
    except psycopg.Error as error:
        raise SystemExit(f'Ошибка PostgreSQL: {error}')
    except OSError as error:
        raise SystemExit(f'Ошибка записи CSV: {error}')
    print(f'Файл сохранён: {args.output}')
