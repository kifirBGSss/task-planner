const express = require('express');
const db = require('./db');

const app = express();
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT ?? 3000);

app.get('/health', async (req, res) => {
    try {
        await db.query('SELECT 1 FROM tasks LIMIT 0');
        res.sendStatus(200);
    } catch (err) {
        console.error('Database check failed:', err.message);
        res.sendStatus(503);
    }
});

app.use('/tasks', express.json(), require('./routes/tasks'));

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status >= 400 && err.status < 500) {
        return res.status(err.status).json({ error: 'Некорректный запрос' });
    }
    console.error(err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
});

const server = app.listen(port, host, () => {
    console.log(`Listening on http://${host}:${server.address().port}`);
});
