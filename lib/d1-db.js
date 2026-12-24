'use strict';
// Adapter over Cloudflare D1.
function d1(binding) {
  const stmt = (sql, a) => binding.prepare(sql).bind(...a.map(x => (x === undefined ? null : x)));
  return {
    all: async (sql, ...a) => (await stmt(sql, a).all()).results,
    get: async (sql, ...a) => (await stmt(sql, a).first()) ?? undefined,
    run: async (sql, ...a) => { const r = await stmt(sql, a).run(); return { lastInsertRowid: r.meta.last_row_id, changes: r.meta.changes }; },
  };
}
module.exports = { d1 };
