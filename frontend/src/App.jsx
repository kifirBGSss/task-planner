import { useEffect, useState } from 'react';
import { request } from './api';
import { downloadCsv } from './csv';

const filters = { all: 'Все', new: 'Новые', in_progress: 'В работе', done: 'Готовые' };

export default function App() {
    const [tasks, setTasks] = useState([]);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [busy, setBusy] = useState(true);
    const [error, setError] = useState('');

    const query = search.trim().toLowerCase();
    const matches = query ? tasks.filter(task =>
        task.title.toLowerCase().includes(query) || task.description?.toLowerCase().includes(query)
    ) : tasks;
    const visible = filter === 'all' ? matches : matches.filter(t => t.status === filter);

    function resetFilters() {
        setSearch('');
        setFilter('all');
    }

    useEffect(() => {
        let active = true;
        request('/tasks').then(list => {
            if (!active) return;
            setTasks(list);
            setBusy(false);
        }).catch(() => {
            if (active) setError('Не удалось загрузить задачи. Обновите страницу.');
        });
        return () => { active = false; };
    }, []);

    async function run(action, message = 'Не удалось сохранить задачу.') {
        setBusy(true);
        setError('');
        try {
            await action();
        } catch {
            setError(message + ' Попробуйте ещё раз.');
        } finally {
            setBusy(false);
        }
    }

    function create(event) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        run(async () => {
            const task = await request('/tasks', 'POST', {
                title: data.get('title').trim(),
                description: data.get('description').trim() || null,
            });
            setTasks(list => [...list, task]);
            resetFilters();
            form.reset();
        });
    }

    function changeStatus(id, status) {
        run(async () => {
            const updated = await request(`/tasks/${id}`, 'PUT', { status });
            setTasks(list => list.map(t => t.id === id ? updated : t));
        });
    }

    function exportCsv() {
        run(async () => {
            const tasks = await request('/tasks');
            downloadCsv(tasks);
        }, 'Не удалось скачать CSV.');
    }

    function remove(task) {
        if (!window.confirm(`Удалить задачу «${task.title}»?`)) return;
        run(async () => {
            await request(`/tasks/${task.id}`, 'DELETE');
            setTasks(list => list.filter(t => t.id !== task.id));
        }, 'Не удалось удалить задачу.');
    }

    return <>
        <header className="top">
            <div className="shell top-inner">
                <div className="brand">
                    <span className="planner-mark" aria-hidden="true" />
                    <h1>Планер задач</h1>
                </div>
                <button className="export-button" type="button" disabled={busy} onClick={exportCsv}>
                    <span className="download-mark" aria-hidden="true" />
                    Скачать CSV
                </button>
            </div>
        </header>
        <main className="shell">
            {error && <p className="error" role="alert">{error}</p>}
            <div className="workspace">
                <section className="form-panel">
                    <h2>Новая задача</h2>
                    <form onSubmit={create}>
                        <div className="field">
                            <label htmlFor="title">Название</label>
                            <input name="title" id="title" pattern=".*\S.*" required disabled={busy} />
                        </div>
                        <div className="field">
                            <label htmlFor="description">Описание <span className="optional">(необязательно)</span></label>
                            <textarea name="description" id="description" rows={4} disabled={busy} />
                        </div>
                        <button className="primary" disabled={busy}>
                            <span className="add-mark" aria-hidden="true" />Добавить задачу
                        </button>
                    </form>
                </section>
                <section className="list-panel">
                    <div className="panel-heading">
                        <h2>Список задач</h2>
                        <div className="search-field">
                            <label htmlFor="search">Поиск по задачам</label>
                            <input id="search" type="search" placeholder="Название или описание"
                                value={search} onChange={e => setSearch(e.target.value)} />
                        </div>
                    </div>
                    <div className="filter-rail" role="group" aria-label="Фильтр по статусу">
                        {Object.entries(filters).map(([key, label]) => (
                            <button key={key} className="filter" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                                {label}<span className="filter-count">
                                    {key === 'all' ? matches.length : matches.filter(t => t.status === key).length}
                                </span>
                            </button>
                        ))}
                    </div>
                    {visible.length ? <div className="table-scroll">
                        <table>
                            <thead><tr><th>Задача</th><th>Статус</th><th>Создана</th><th><span className="sr-only">Действия</span></th></tr></thead>
                            <tbody>
                                {visible.map(task => (
                                    <tr key={task.id}>
                                        <td className="task-name">
                                            <strong>{task.title}</strong>
                                            {task.description && <span>{task.description}</span>}
                                        </td>
                                        <td>
                                            <select className={`task-status ${task.status}`} value={task.status}
                                                aria-label={`Статус задачи «${task.title}»`} disabled={busy}
                                                onChange={e => changeStatus(task.id, e.target.value)}>
                                                {task.status === 'new' && <option value="new" disabled hidden>Новая</option>}
                                                <option value="in_progress">В работе</option>
                                                <option value="done">Готово</option>
                                            </select>
                                        </td>
                                        <td className="date">{new Date(task.created_at).toLocaleDateString('ru-RU')}</td>
                                        <td>
                                            <button className="remove" disabled={busy} onClick={() => remove(task)}
                                                aria-label={`Удалить задачу «${task.title}»`}>Удалить</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div> : <div className="list-message" role="status">
                        {busy ? (error ? 'Список недоступен' : 'Загрузка…') : !tasks.length ? 'Пока нет задач' : <>
                            <p>{query ? 'По вашему запросу ничего не найдено' : 'Нет задач с таким статусом'}</p>
                            <button className="text-button" onClick={resetFilters}>Сбросить фильтры</button>
                        </>}
                    </div>}
                </section>
            </div>
        </main>
    </>;
}
