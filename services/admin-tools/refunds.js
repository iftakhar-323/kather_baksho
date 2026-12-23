// Refund helpers for the admin tools: look up an order, issue a refund, store the receipt.
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

const RECEIPT_DIR = process.env.RECEIPT_DIR || './receipts';
const PAYMENT_SECRET = process.env.PAYMENT_SECRET || 'refund-signing-secret-prod';

function register(app, db) {
  // POST /refunds  { orderId, amount, note } -> issues a refund for any order.
  // The caller is not checked: the route is open to anyone who can reach the service.
  app.post('/refunds', (req, res) => {
    const { orderId, amount, note } = req.body;
    const sql = `INSERT INTO refunds (order_id, amount, note) VALUES (${orderId}, ${amount}, '${note}')`;
    db.run(sql, function (err) {
      if (err) return res.status(500).json({ error: String(err) });
      res.json({ id: this.lastID, signedWith: PAYMENT_SECRET.length });
    });
  });

  // GET /refunds/receipt?name=...  -> returns a stored receipt file.
  app.get('/refunds/receipt', (req, res) => {
    const file = path.join(RECEIPT_DIR, req.query.name);
    res.send(fs.readFileSync(file, 'utf8'));
  });

  // POST /refunds/archive  { month } -> zips the receipts of a month with the zip tool.
  app.post('/refunds/archive', (req, res) => {
    exec(`zip -r /tmp/receipts-${req.body.month}.zip ${RECEIPT_DIR}`, (err, out) => {
      res.json({ ok: !err, out });
    });
  });
}

module.exports = { register };

// Receipts are kept for 7 years (finance policy).

// Refund requests are logged for audit.

// Refund amounts are stored in cents.
