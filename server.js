'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { App, STAGES, STATUSES, BOTS_DEFAULT } = require('./lib/app');
const uw = require('./lib/underwrite');
const legal = require('./lib/legal');

function loadConfig(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const f = path.join(dataDir, 'secrets.json');
  let c = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  if (!c) {
    c = { pin: String(crypto.randomInt(100000, 999999)), secret: crypto.randomBytes(32).toString('hex'), bots: {} };
    for (const b of BOTS_DEFAULT) c.bots[b] = { secret: crypto.randomBytes(32).toString('hex'), scope: b === 'claude' ? 'read' : 'write' };
    fs.writeFileSync(f, JSON.stringify(c, null, 2), { mode: 0o600 });
    console.log(`[setup] Wrote ${f} (PIN + bot secrets). Never commit or paste it.`);
  }
  if (process.env.DEALDESK_PIN) c.pin = process.env.DEALDESK_PIN;
  return c;
}

function createServer(app) {
  const pub = path.join(__dirname, 'public');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.css': 'text/css' };
  const rate = new Map();
  const limited = (k, max = 120) => { const t = Math.floor(Date.now() / 60000); const e = rate.get(k); if (!e || e.t !== t) { rate.set(k, { t, n: 1 }); return false; } return ++e.n > max; };

  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const send = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
    try {
      if (!url.pathname.startsWith('/api/')) {
        let p = url.pathname === '/' ? '/index.html' : url.pathname;
        const fp = path.join(pub, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
        if (!fp.startsWith(pub) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); return res.end('not found'); }
        res.writeHead(200, { 'content-type': types[path.extname(fp)] || 'application/octet-stream', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:" });
        return res.end(fs.readFileSync(fp));
      }
      let raw = ''; for await (const ch of req) { raw += ch; if (raw.length > 2e6) throw new Error('too large'); }
      const body = raw ? JSON.parse(raw) : {};
      const ip = req.socket.remoteAddress;
      if (limited('ip:' + ip, 300)) return send(429, { error: 'rate limited' });

      if (url.pathname === '/api/login' && req.method === 'POST') {
        if (limited('login:' + ip, 8)) return send(429, { error: 'too many attempts' });
        if (!app.checkPin(body.pin)) { app.audit('anon', 'login.fail', 'auth', null, { ip }); return send(401, { error: 'bad pin' }); }
        app.audit('randy', 'login', 'auth', null, {});
        return send(200, { token: app.pinToken('randy') });
      }
      // identify caller
      let who = null;
      const bearer = (req.headers.authorization || '').replace(/^Bearer /, '') || url.searchParams.get('token');
      if (bearer) who = app.verifyToken(bearer);
      if (!who && req.headers['x-bot']) {
        const r = app.verifyBot(req.headers, req.method, url.pathname, raw);
        if (r.error) { app.audit(String(req.headers['x-bot']).slice(0, 30), 'auth.fail', 'bot', null, { why: r.error }); return send(401, { error: r.error }); }
        who = r;
      }
      if (!who) return send(401, { error: 'auth required' });
      if (limited('who:' + who.actor, who.human ? 600 : 120)) return send(429, { error: 'rate limited' });
      const write = req.method !== 'GET';
      if (write && who.scope !== 'write') return send(403, { error: 'read-only credential' });
      const human = who.human;
      const r = (p) => url.pathname === p;
      const m = (re) => url.pathname.match(re);
      let mm;

      // ---- reads
      if (r('/api/me')) return send(200, { actor: who.actor, human, scope: who.scope, kill: app.killed(), stages: STAGES, statuses: STATUSES, lanes: uw.LANES });
      if (r('/api/dashboard')) return send(200, app.dashboard());
      if (r('/api/investor')) return send(200, app.investor());
      if (r('/api/deals') && !write) return send(200, app.listDeals(Object.fromEntries(url.searchParams)));
      if ((mm = m(/^\/api\/deals\/(\d+)$/)) && !write) {
        const row = app.q1('SELECT * FROM deals WHERE id=?', +mm[1]); if (!row) return send(404, { error: 'not found' });
        return send(200, { ...app.dealOut(row), buyers: app.matchBuyers(+mm[1]), history: app.q("SELECT * FROM audit WHERE entity='deal' AND entity_id=? ORDER BY id DESC LIMIT 100", +mm[1]),
          gate: legal.outreachGate(row.lane, row.state) });
      }
      if (r('/api/contacts')) return send(200, app.q('SELECT * FROM contacts ORDER BY id DESC LIMIT 500'));
      if (r('/api/buyers') && !write) return send(200, app.q('SELECT * FROM buyers').map(b => ({ ...b, lanes: JSON.parse(b.lanes), states: JSON.parse(b.states), financing: JSON.parse(b.financing) })));
      if (r('/api/drafts') && !write) return send(200, app.q('SELECT * FROM drafts ORDER BY id DESC LIMIT 200'));
      if (r('/api/audit')) return send(200, app.q('SELECT * FROM audit ORDER BY id DESC LIMIT 200'));
      if (r('/api/knowledge') && !write) {
        const q = url.searchParams.get('q');
        return send(200, q ? app.q('SELECT id,title,source_tag,source_ref,source_date,is_current,note,substr(body,1,300) snippet FROM knowledge WHERE title LIKE ? OR body LIKE ? ORDER BY is_current DESC, id DESC LIMIT 50', `%${q}%`, `%${q}%`)
          : app.q('SELECT id,title,source_tag,source_ref,source_date,is_current,note FROM knowledge ORDER BY id DESC LIMIT 200'));
      }
      if (r('/api/lessons') && !write) return send(200, app.q('SELECT * FROM lessons ORDER BY id DESC LIMIT 100'));
      if (r('/api/messages') && !write) {
        const since = +url.searchParams.get('since') || 0, channel = url.searchParams.get('channel') || undefined;
        const wait = Math.min(+url.searchParams.get('wait') || 0, 55);
        let msgs = app.listMessages({ channel, since });
        if (!msgs.length && wait) { // long-poll
          msgs = await new Promise(resolve => {
            const t = setTimeout(() => { app.subs.delete(fn); resolve([]); }, wait * 1000);
            const fn = ev => { if (ev.type === 'message') { clearTimeout(t); app.subs.delete(fn); resolve(app.listMessages({ channel, since })); } };
            app.subs.add(fn); res.on('close', () => { clearTimeout(t); app.subs.delete(fn); });
          });
        }
        return send(200, { messages: msgs, bots: app.q('SELECT * FROM bot_status') });
      }
      if (r('/api/stream')) { // SSE
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
        res.write(': ok\n\n');
        const fn = ev => res.write(`data: ${JSON.stringify(ev)}\n\n`);
        app.subs.add(fn); const hb = setInterval(() => res.write(': hb\n\n'), 20000);
        res.on('close', () => { app.subs.delete(fn); clearInterval(hb); });
        return;
      }

      // ---- writes
      if (r('/api/messages') && write) return send(200, app.postMessage(body, who.actor));
      if ((mm = m(/^\/api\/messages\/(\d+)\/(read|ack)$/)) && write) { app.receipt(+mm[1], who.actor, mm[2]); return send(200, { ok: true }); }
      if (r('/api/status') && write) { app.touchBot(who.actor, String(body.line || '').slice(0, 200)); app.emit({ type: 'status' }); return send(200, { ok: true }); }
      if (r('/api/deals') && write) {
        if (Array.isArray(body.deals)) return send(200, { results: body.deals.map(d => app.upsertDeal(d, who.actor)) });
        return send(200, app.upsertDeal(body, who.actor));
      }
      if ((mm = m(/^\/api\/deals\/(\d+)$/)) && req.method === 'PATCH') return send(200, app.dealOut(app.updateDeal(+mm[1], body, who.actor)));
      if (r('/api/buyers') && write) {
        const cid = body.contact ? app.upsertContact({ ...body.contact, kind: 'buyer' }) : null;
        const x = app.run('INSERT INTO buyers(contact_id,name,lanes,states,price_min,price_max,financing,source,notes) VALUES(?,?,?,?,?,?,?,?,?)', cid, body.name || '', JSON.stringify(body.lanes || []), JSON.stringify(body.states || []), body.price_min || 0, body.price_max || 0, JSON.stringify(body.financing || []), body.source || '', body.notes || '');
        app.audit(who.actor, 'buyer.create', 'buyer', Number(x.lastInsertRowid), {}); return send(200, { id: Number(x.lastInsertRowid) });
      }
      if (r('/api/contacts') && write) { const id = app.upsertContact(body); app.audit(who.actor, 'contact.upsert', 'contact', id, {}); return send(200, { id }); }
      if ((mm = m(/^\/api\/contacts\/(\d+)$/)) && req.method === 'PATCH') {
        app.run('UPDATE contacts SET notes=COALESCE(?,notes), next_followup=COALESCE(?,next_followup), last_touch=COALESCE(?,last_touch), opted_in=COALESCE(?,opted_in) WHERE id=?', body.notes ?? null, body.next_followup ?? null, body.last_touch ?? null, body.opted_in ?? null, +mm[1]);
        app.audit(who.actor, 'contact.update', 'contact', +mm[1], body); return send(200, { ok: true });
      }
      if (r('/api/drafts') && write) return send(200, app.createDraft(body, who.actor));
      if ((mm = m(/^\/api\/drafts\/(\d+)\/(approve|reject|edit)$/)) && write) {
        // AUTHORIZATION RULE: only Randy's human session may decide a draft. A bot message is never authorization.
        if (!human) { app.audit(who.actor, 'draft.decide.denied', 'draft', +mm[1], {}); return send(403, { error: 'only Randy can approve, edit or reject' }); }
        try { return send(200, app.decideDraft(+mm[1], mm[2], body.body, who.actor)); } catch (e) { return send(409, { error: e.message }); }
      }
      if (r('/api/underwrite') && write) return send(200, uw.underwrite(body)); // stateless calculator
      if (r('/api/kill') && write) {
        if (!human) return send(403, { error: 'only Randy can toggle the kill switch' });
        app.setSetting('kill', body.on ? '1' : '0'); app.audit(who.actor, 'kill', 'settings', null, { on: !!body.on }); app.emit({ type: 'kill' });
        return send(200, { kill: app.killed() });
      }
      if (r('/api/knowledge') && write) {
        const x = app.run('INSERT INTO knowledge(title,source_tag,source_ref,source_date,is_current,body,created_at) VALUES(?,?,?,?,?,?,?)', body.title || '', body.source_tag || '', body.source_ref || '', body.source_date || '', body.is_current ?? 1, body.body || '', new Date().toISOString());
        app.audit(who.actor, 'knowledge.add', 'knowledge', Number(x.lastInsertRowid), { title: body.title }); return send(200, { id: Number(x.lastInsertRowid) });
      }
      if ((mm = m(/^\/api\/knowledge\/(\d+)\/note$/)) && write) { // body is immutable; only the note/current flag may change
        app.run('UPDATE knowledge SET note=COALESCE(?,note), is_current=COALESCE(?,is_current) WHERE id=?', body.note ?? null, body.is_current ?? null, +mm[1]);
        app.audit(who.actor, 'knowledge.note', 'knowledge', +mm[1], body); return send(200, { ok: true });
      }
      if (r('/api/lessons') && write) { app.run('INSERT INTO lessons(deal_id,lesson,author,at) VALUES(?,?,?,?)', body.deal_id ?? null, String(body.lesson || '').slice(0, 2000), who.actor, new Date().toISOString()); return send(200, { ok: true }); }
      return send(404, { error: 'no such route' });
    } catch (e) { send(e instanceof SyntaxError ? 400 : 500, { error: e.message }); }
  });
}

if (require.main === module) {
  const dataDir = process.env.DEALDESK_DATA || path.join(__dirname, 'data');
  const cfg = loadConfig(dataDir);
  const app = new App(path.join(dataDir, 'dealdesk.sqlite'), cfg);
  // One-time queued request (Randy, 2026-12-18): ask Grok Bot where the comping rules live.
  if (app.setting('seed_grok_comps', '0') !== '1') {
    app.postMessage({ channel: 'grok-claude', kind: 'ping', topic: 'comping-rules', body:
      '@grok_bot Randy asked me to request your comping rules for the shared underwriting engine: same side of the road, max distance, sq-ft tolerance, and your photo-comparison process (look-alike comps + rehab estimate from photos). Please post where they are saved (Deal Desk doc/section name) or paste them here. No passwords, tokens, or full seller phone numbers/emails. Until I have them, comps run on standard formulas, so no offers should go out based on them. Notification only; this is not an approval of anything.' }, 'claude_code');
    app.setSetting('seed_grok_comps', '1');
  }
  const port = +process.env.PORT || 8787;
  createServer(app).listen(port, () => console.log(`Deal Desk on :${port}`));
}
module.exports = { createServer, loadConfig };
