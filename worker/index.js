// Cloudflare Worker entry. Bindings: DB (D1). Secrets: PIN, TOKEN_SECRET, BOT_SECRETS
// (JSON like {"muse":{"secret":"...","scope":"write"},"claude":{"secret":"...","scope":"read"}}).
import { App } from '../lib/app.js';
import { d1 } from '../lib/d1-db.js';
import { handle } from '../lib/router.js';
let app;
export default {
  async fetch(req, env) {
    if (!env.PIN || !env.TOKEN_SECRET || !env.BOT_SECRETS) return new Response(JSON.stringify({ error: 'secrets not configured' }), { status: 503, headers: { 'content-type': 'application/json' } });
    app ??= new App(d1(env.DB), { pin: String(env.PIN), secret: env.TOKEN_SECRET, bots: JSON.parse(env.BOT_SECRETS) });
    return handle(app, req, req.headers.get('cf-connecting-ip') || 'x');
  },
};
