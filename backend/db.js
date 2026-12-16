const { Pool } = require('pg');

const db = new Pool({ connectionTimeoutMillis: 5000 });
db.on('error', err => console.error('PostgreSQL:', err.message));

module.exports = db;
