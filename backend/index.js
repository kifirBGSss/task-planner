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

const server = app.listen(port, host, () => {
    console.log(`Listening on http://${host}:${server.address().port}`);
});
