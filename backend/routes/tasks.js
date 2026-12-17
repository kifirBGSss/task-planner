const router = require('express').Router();
const db = require('../db');

router.get('/', async (req, res) => {
    const { rows } = await db.query('SELECT * FROM tasks ORDER BY id');
    res.json(rows);
});

router.post('/', async (req, res) => {
    const { title, description = null } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim() || title.includes('\0')) {
        return res.status(400).json({ error: 'Укажите название задачи' });
    }
    if (description !== null && (typeof description !== 'string' || description.includes('\0'))) {
        return res.status(400).json({ error: 'Некорректное описание' });
    }

    const { rows } = await db.query(
        'INSERT INTO tasks (title, description) VALUES ($1, $2) RETURNING *',
        [title.trim(), description]
    );
    res.status(201).json(rows[0]);
});

router.param('id', (req, res, next, id) => {
    if (!/^\d+$/.test(id) || Number(id) < 1 || Number(id) > 2147483647) {
        return res.status(400).json({ error: 'Некорректный номер задачи' });
    }
    next();
});

router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const status = req.body?.status;
    if (status !== 'in_progress' && status !== 'done') {
        return res.status(400).json({ error: 'Выберите «В работе» или «Готово»' });
    }

    const { rows } = await db.query(
        'UPDATE tasks SET status = $1 WHERE id = $2 RETURNING *', [status, id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Задача не найдена' });
    res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
    const { rowCount } = await db.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    if (!rowCount) return res.status(404).json({ error: 'Задача не найдена' });
    res.sendStatus(204);
});

module.exports = router;
