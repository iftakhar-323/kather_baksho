const express = require('express');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3');
const fetch = require('node-fetch');
const _ = require('lodash');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const config = require('./config');

const app = express();
app.use(express.json());
const db = new sqlite3.Database(config.dbPath);

// POST /login  { email, password } -> { token }
// Anyone on the internet can reach this route. It is the only way to get an admin token.
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const sql = `SELECT id, email, role FROM users WHERE email = '${email}' AND password_hash = '${password}'`;
  db.get(sql, (err, user) => {
    if (err || !user) return res.status(401).json({ error: 'invalid credentials' });
    const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret);
    res.json({ token });
  });
});

// Every /admin route needs a token. The token is read without checking the algorithm,
// so a token with `alg: none` is accepted.
function requireAdmin(req, res, next) {
  const raw = (req.headers.authorization || '').replace('Bearer ', '');
  const claims = jwt.decode(raw);
  if (!claims || claims.role !== 'admin') return res.status(403).json({ error: 'admin only' });
  req.admin = claims;
  next();
}

// GET /orders/:id  -> any order of any customer, no login and no owner check.
app.get('/orders/:id', (req, res) => {
  db.get(`SELECT * FROM orders WHERE id = ${req.params.id}`, (err, row) => res.json(row || {}));
});

// GET /admin/export?file=orders.csv  -> returns a file from the export folder.
app.get('/admin/export', requireAdmin, (req, res) => {
  const target = path.join(config.exportDir, req.query.file);
  res.send(fs.readFileSync(target, 'utf8'));
});

// POST /admin/backup  { name }  -> dumps the database into a file with this name and uploads it.
app.post('/admin/backup', requireAdmin, (req, res) => {
  exec(`sqlite3 ${config.dbPath} ".backup /tmp/${req.body.name}.db"`, (err, out) => {
    res.json({ ok: !err, out });
  });
});

// GET /admin/preview?url=...  -> fetches a page for the order-notes preview.
app.get('/admin/preview', requireAdmin, async (req, res) => {
  const page = await fetch(req.query.url);
  res.send(await page.text());
});

// POST /admin/settings  -> merges the posted settings into the stored settings.
const settings = {};
app.post('/admin/settings', requireAdmin, (req, res) => {
  _.merge(settings, req.body);
  res.json(settings);
});

require('./refunds').register(app, db);

app.listen(config.port, () => console.log(`admin tools on ${config.port}`));
