import argparse
import csv
from datetime import UTC
from pathlib import Path
from tempfile import NamedTemporaryFile

import psycopg
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
QUERY = 'SELECT id, title, description, status, created_at FROM tasks ORDER BY id'


def export_tasks(path):
    temp = None
    try:
        with psycopg.connect(connect_timeout=5) as db, db.execute(QUERY) as rows:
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
    parser = argparse.ArgumentParser(description='Выгрузка задач из PostgreSQL в CSV')
    parser.add_argument('--output', type=Path, default=ROOT / 'tasks.csv')
    args = parser.parse_args()
    load_dotenv(ROOT / 'backend/.env', encoding='utf-8-sig', interpolate=False)
    try:
        export_tasks(args.output)
    except (OSError, psycopg.Error) as error:
        raise SystemExit(f'Ошибка выгрузки: {error}')
    print(f'Файл сохранён: {args.output}')
