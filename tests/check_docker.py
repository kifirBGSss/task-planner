"""Проверка повторной установки и выгрузки из Docker на Windows."""
import csv
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]


def check(folder):
    project = 'planner-test-' + uuid4().hex[:12]
    env = dict(os.environ, COMPOSE_PROJECT_NAME=project, APP_HOST='127.0.0.1', PYTHONUTF8='1')
    env.pop('POSTGRES_PASSWORD', None)
    env.pop('COMPOSE_FILE', None)
    env.pop('APP_PORT', None)

    def run(*cmd):
        return subprocess.check_output(cmd, cwd=folder, env=env, encoding='utf-8', timeout=300).strip()

    def start():
        return run('powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass',
                   '-File', 'scripts/start.ps1') + 'tasks'

    for name in ['backend', 'database', 'frontend', 'scripts']:
        shutil.copytree(ROOT / name, folder / name, ignore=shutil.ignore_patterns(
            '.env', 'node_modules', 'dist', '__pycache__', '.venv'))
    shutil.copy(ROOT / 'compose.yaml', folder)

    try:
        req = Request(start(), data=b'{"title":"Test, CSV"}', headers={'Content-Type': 'application/json'})
        task = json.load(urlopen(req, timeout=10))
        (folder / '.env').unlink()
        assert json.load(urlopen(start(), timeout=10)) == [task], 'Задача пропала при повторном запуске'

        run('docker', 'compose', 'stop', 'web', 'api')
        run(sys.executable, 'scripts/export_tasks.py')
        with (folder / 'tasks.csv').open(encoding='utf-8-sig', newline='') as file:
            rows = list(csv.DictReader(file))
        assert len(rows) == 1 and rows[0]['title'] == task['title'], 'Неверное содержимое CSV'
    finally:
        env['POSTGRES_PASSWORD'] = 'cleanup'
        run('docker', 'compose', '-p', project, 'down', '--volumes')


if __name__ == '__main__':
    with TemporaryDirectory() as temp:
        check(Path(temp))
    print('Проверка пройдена')
