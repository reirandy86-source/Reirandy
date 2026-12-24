'use strict';
// Async adapter over node:sqlite, same shape as the D1 adapter, so tests and local runs share the Worker code path.
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs'), path = require('path');
function openNode(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(fs.readFileSync(path.join(__dirname, '..', 'migrations', '0001_init.sql'), 'utf8'));
  return {
    all: async (sql, ...a) => db.prepare(sql).all(...a),
    get: async (sql, ...a) => db.prepare(sql).get(...a),
    run: async (sql, ...a) => { const r = db.prepare(sql).run(...a); return { lastInsertRowid: Number(r.lastInsertRowid), changes: Number(r.changes) }; },
  };
}
module.exports = { openNode };
