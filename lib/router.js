'use strict';
// Fetch-API router: runs unchanged on Node 22 (server.js) and Cloudflare Workers (worker/index.js).
const { STAGES, STATUSES } = require('./app');
const uw = require('./underwrite');
const legal = require('./legal');
const { RULES } = require('./rules');
const brain = require('./brain');
const openapi = require('./openapi');
const tpl = require('./templates');
const mcp = require('./mcp');

const rate = new Map();
const limited = (k, max) => { const t = Math.floor(Date.now() / 60000); const e = rate.get(k); if (!e || e.t !== t) { rate.set(k, { t, n: 1 }); if (rate.size > 5000) rate.clear(); return false; } return ++e.n > max; };
const bad = new Map();   // failed key-only logins per ip per minute (good ones are not counted)
const keyFails = (ip, bump) => { const t = Math.floor(Date.now() / 60000); let e = bad.get(ip); if (!e || e.t !== t) { e = { t, n: 0 }; if (bad.size > 5000) bad.clear(); bad.set(ip, e); } if (bump) e.n++; return e.n; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const J = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function handle(app, req, ip = 'x', inner = null) {
  const url = new URL(req.url); let mm0;
  try {
    await app.ensureSeed();
    const raw = req.method === 'GET' || req.method === 'HEAD' ? '' : await req.text();
    if (raw.length > 2e6) return J(413, { error: 'too large' });
    const body = raw ? JSON.parse(raw) : {};
    if (!inner && limited('ip:' + ip, 300)) return J(429, { error: 'rate limited' });
    const path = url.pathname, method = req.method;

    if (path === '/api/login' && method === 'POST') {
      if (limited('login:' + ip, 8)) return J(429, { error: 'too many attempts' });
      if (!app.checkPin(body.pin)) { await app.audit('anon', 'login.fail', 'auth', null, {}); return J(401, { error: 'bad pin' }); }
      await app.audit('randy', 'login', 'auth', null, {});
      return J(200, { token: await app.pinToken('randy') });
    }
    if (path === '/api/openapi.json' && method === 'GET') return J(200, openapi.spec(url.origin));   // public, no secret in it
    if ((mm0 = path.match(/^\/api\/mcp(?:\/([A-Za-z0-9_]{20,200}))?$/))) {   // MCP for ChatGPT's custom connector. The key can ride in the address because that connector may offer no header field.
      if (method !== 'POST') return J(405, { error: 'POST only' });
      if (keyFails(ip) >= 20) return J(429, { error: 'too many attempts' });
      const key = mm0[1] || (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      const v = key ? await app.verifyBotKeyOnly(key) : { error: 'no key' };
      if (v.error || v.actor !== 'chatgpt') { keyFails(ip, true); await app.audit('unknown', 'auth.fail', 'bot', null, { why: 'mcp key' }); return J(401, { error: 'bad key' }); }
      if (limited('who:chatgpt', 120)) return J(429, { error: 'rate limited' });
      const out = await mcp.serve((rq, i, w) => handle(app, rq, 'mcp-inner', w), v, body);
      return out === null ? new Response(null, { status: 202 }) : J(200, out);
    }
    let who = inner || null;
    const bearer = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
    if (bearer && !who) who = await app.verifyToken(bearer);
    if (!who && req.headers.get('x-bot') && bearer && !req.headers.get('x-sig')) {
      if (limited('botfail:' + ip, 20)) return J(429, { error: 'too many attempts' });
      const r = await app.verifyBotBearer(req.headers.get('x-bot'), bearer);
      if (r.error) { await app.audit(String(req.headers.get('x-bot')).slice(0, 30), 'auth.fail', 'bot', null, { why: r.error }); return J(401, { error: r.error }); }
      who = r;
    }
    if (!who && bearer && !req.headers.get('x-bot') && !req.headers.get('x-sig')) {   // ChatGPT Actions sends one header only, so the bot key alone says who it is
      if (keyFails(ip) >= 20) return J(429, { error: 'too many attempts' });
      const r = await app.verifyBotKeyOnly(bearer);
      if (r.error) { keyFails(ip, true); await app.audit('unknown', 'auth.fail', 'bot', null, { why: r.error }); } else who = r;
    }
    if (!who && req.headers.get('x-bot')) {
      const hd = Object.fromEntries(['x-bot', 'x-ts', 'x-nonce', 'x-sig'].map(k => [k, req.headers.get(k)]));
      const r = await app.verifyBot(hd, method, path, raw);
      if (r.error) { await app.audit(String(hd['x-bot']).slice(0, 30), 'auth.fail', 'bot', null, { why: r.error }); return J(401, { error: r.error }); }
      who = r;
    }
    if (!who) return J(401, { error: 'auth required' });
    if (!inner && limited('who:' + who.actor, who.human ? 600 : 120)) return J(429, { error: 'rate limited' });
    if (who.actor === 'chatgpt' && !inner) {   // ChatGPT only gets the calls in openapi.js, never the rest of the bot routes
      const ok = (method === 'GET' && ['/api/brain', '/api/rules', '/api/deals', '/api/messages', '/api/drafts', '/api/training'].includes(path)) || (method === 'POST' && ['/api/deals', '/api/messages', '/api/drafts', '/api/training/ack', '/api/lessons/propose'].includes(path));
      if (!ok) { await app.audit('chatgpt', 'route.denied', 'bot', null, { method, path: path.slice(0, 60) }); return J(403, { error: 'ChatGPT can only use the calls in /api/openapi.json' }); }
    }
    const write = method !== 'GET';
    if (write && who.scope !== 'write') return J(403, { error: 'read-only credential' });
    const human = who.human; let mm;
    const m = re => path.match(re);

    // ---- reads
    if (path === '/api/me') return J(200, { actor: who.actor, human, scope: who.scope, kill: await app.killed(), stages: STAGES, statuses: STATUSES, lanes: uw.LANES });
    if (path === '/api/pulse') return J(200, await app.pulse());
    if (path === '/api/dashboard') { const dsh = await app.dashboard(); if (who.human) for (const w of dsh.waiting_on_randy) if (w.channel === 'email') w.to_address = await app.setting('draftto:' + w.id, null); return J(200, dsh); }
    if (path === '/api/investor') return J(200, await app.investor());
    if (path === '/api/deals' && !write) return J(200, await app.listDeals(Object.fromEntries(url.searchParams)));
    if ((mm = m(/^\/api\/deals\/(\d+)$/)) && !write) {
      const row = await app.q1('SELECT * FROM deals WHERE id=?', +mm[1]); if (!row) return J(404, { error: 'not found' });
      return J(200, { ...app.dealOut(row), buyers: await app.matchBuyers(+mm[1]), history: await app.q("SELECT * FROM audit WHERE entity='deal' AND entity_id=? ORDER BY id DESC LIMIT 100", +mm[1]), gate: legal.outreachGate(row.lane, row.state, (() => { try { return JSON.parse(row.inputs || '{}'); } catch (e) { return {}; } })()) });
    }
    if (path === '/api/contacts' && !write) return J(200, who.human ? await app.contactsFull() : await app.q('SELECT * FROM contacts ORDER BY id DESC LIMIT 500'));
    if (path === '/api/summary' && !write) return J(200, await app.summary());
    if (path === '/api/sent' && !write) return J(200, await app.sentList());
    if (path === '/api/brain' && !write) {
      const b = await brain.build(app);
      return url.searchParams.get('format') === 'md' ? new Response(brain.toMarkdown(b), { status: 200, headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'no-store' } }) : J(200, b);
    }
    if (path === '/api/rules' && !write) return J(200, { rules: RULES });
    if (path === '/api/birddog' && !write) return J(200, await app.birdDogBoard());
    if (path === '/api/buyers' && !write) return J(200, (await app.q('SELECT b.*, c.phone_masked, c.email_masked FROM buyers b LEFT JOIN contacts c ON c.id=b.contact_id')).map(b => ({ ...b, lanes: JSON.parse(b.lanes), states: JSON.parse(b.states), financing: JSON.parse(b.financing) })));
    if (path === '/api/drafts' && !write) {
      const w = [], a = []; for (const k of ['state', 'kind', 'deal_id', 'channel']) { const v = url.searchParams.get(k); if (v) { w.push(k + '=?'); a.push(k === 'deal_id' ? +v : v); } }
      const lim = Math.min(+url.searchParams.get('limit') || 200, 2000);
      return J(200, await app.q('SELECT * FROM drafts' + (w.length ? ' WHERE ' + w.join(' AND ') : '') + ' ORDER BY id DESC LIMIT ' + lim, ...a));
    }
    if (path === '/api/audit') return J(200, await app.q('SELECT * FROM audit ORDER BY id DESC LIMIT 200'));
    if (path === '/api/knowledge' && !write) {
      const q = url.searchParams.get('q');
      return J(200, q ? await app.q('SELECT id,title,source_tag,source_ref,source_date,is_current,note,substr(body,1,300) snippet FROM knowledge WHERE title LIKE ? OR body LIKE ? ORDER BY is_current DESC, id DESC LIMIT 50', `%${q}%`, `%${q}%`)
        : await app.q('SELECT id,title,source_tag,source_ref,source_date,is_current,note FROM knowledge ORDER BY id DESC LIMIT 200'));
    }
    if (path === '/api/training' && !write) { const txt = await app.trainingText(); if (url.searchParams.get('format') === 'json') return J(200, { version: await app.trainingVersion(), text: txt }); return new Response(txt, { status: 200, headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'no-store', 'x-training-version': (await app.trainingVersion()) } }); }
    if (path === '/api/training/status' && !write) return J(200, await app.trainingStatus());
    if (path === '/api/guides' && !write) { const g = tpl.guidesFor('wholesaling'); return J(200, Object.entries(g).map(([id, x]) => ({ id, title: x.title }))); }
    if ((mm = m(/^\/api\/guides\/([a-z0-9_]+)$/)) && !write) { const g = tpl.guidesFor('wholesaling')[mm[1]]; if (!g) return J(404, { error: 'no such guide' }); if (url.searchParams.get('format') === 'json') return J(200, { id: mm[1], title: g.title, text: tpl.renderGuide(g) }); return new Response(tpl.renderGuide(g), { status: 200, headers: { 'content-type': 'text/markdown; charset=utf-8', 'cache-control': 'no-store' } }); }
    if (path === '/api/lessons/proposed' && !write) return J(200, await app.learnedList(url.searchParams.get('state') || undefined));
    if (path === '/api/lessons' && !write) return J(200, await app.q('SELECT * FROM lessons ORDER BY id DESC LIMIT 100'));
    if (path === '/api/messages' && !write) {
      const since = +url.searchParams.get('since') || 0, channel = url.searchParams.get('channel') || undefined;
      const wait = Math.min(+url.searchParams.get('wait') || 0, 20);
      let msgs = await app.listMessages({ channel, since, limit: url.searchParams.get('limit') || 100 });
      // Long-poll: re-check every 2s up to `wait` seconds (Workers have no cross-request push without Durable Objects).
      for (let t = 0; !msgs.length && t < wait; t += 2) { await sleep(2000); msgs = await app.listMessages({ channel, since }); }
      return J(200, { messages: msgs, bots: await app.q('SELECT * FROM bot_status') });
    }

    // ---- writes
    if (path === '/api/messages' && write) {
      const out = await app.postMessage(body, who.actor);
      // Routine replies: once the third bot posts "AGREED draft N", the server re-checks that draft (switch, content rules, all three agreed).
      const ag = !human && String(body.body || '').match(/AGREED draft (\d+)/i); if (ag) await app.maybeAutoApprove(+ag[1]).catch(() => null);
      return J(200, out);
    }
    if ((mm = m(/^\/api\/messages\/(\d+)\/(read|ack)$/)) && write) { await app.receipt(+mm[1], who.actor, mm[2]); return J(200, { ok: true }); }
    if (path === '/api/wake' && write && !who.human) { try { return J(200, await app.setWake(who.actor, body.url, body.auth)); } catch (e) { return J(422, { error: e.message }); } }
    if (path === '/api/status' && write) { await app.touchBot(who.actor, String(body.line || '').slice(0, 200)); return J(200, { ok: true }); }
    if (path === '/api/deals' && write) {
      if (Array.isArray(body.deals)) { const results = []; for (const d of body.deals.slice(0, 100)) results.push(await app.upsertDeal(d, who.actor)); return J(200, { results }); }
      return J(200, await app.upsertDeal(body, who.actor));
    }
    if ((mm = m(/^\/api\/deals\/(\d+)\/merge$/)) && write) { try { return J(200, await app.mergeDeals(+mm[1], +body.into, who.actor)); } catch (e) { return J(422, { error: e.message }); } }
    if ((mm = m(/^\/api\/deals\/(\d+)$/)) && method === 'PATCH') return J(200, app.dealOut(await app.updateDeal(+mm[1], body, who.actor)));
    if ((mm = m(/^\/api\/buyers\/(\d+)$/)) && method === 'PATCH') {
      const b = await app.q1('SELECT * FROM buyers WHERE id=?', +mm[1]); if (!b) return J(404, { error: 'not found' });
      const js = (k, d) => (body[k] !== undefined ? JSON.stringify(body[k]) : d);
      await app.run('UPDATE buyers SET name=?, lanes=?, states=?, price_min=?, price_max=?, financing=?, notes=? WHERE id=?',
        body.name ?? b.name, js('lanes', b.lanes), js('states', b.states), body.price_min ?? b.price_min, body.price_max ?? b.price_max, js('financing', b.financing), body.notes ?? b.notes, b.id);
      await app.audit(who.actor, 'buyer.update', 'buyer', b.id, {}); return J(200, { id: b.id });
    }
    if (path === '/api/buyers' && write) {
      const cid = body.contact ? await app.upsertContact({ ...body.contact, kind: 'buyer' }) : null;
      const x = await app.run('INSERT INTO buyers(contact_id,name,lanes,states,price_min,price_max,financing,source,notes) VALUES(?,?,?,?,?,?,?,?,?)', cid, body.name || '', JSON.stringify(body.lanes || []), JSON.stringify(body.states || []), body.price_min || 0, body.price_max || 0, JSON.stringify(body.financing || []), body.source || '', body.notes || '');
      await app.audit(who.actor, 'buyer.create', 'buyer', x.lastInsertRowid, {}); return J(200, { id: x.lastInsertRowid });
    }
    if (path === '/api/contacts' && write) { const id = await app.upsertContact(body); await app.audit(who.actor, 'contact.upsert', 'contact', id, {}); return J(200, { id }); }
    if ((mm = m(/^\/api\/contacts\/(\d+)$/)) && method === 'PATCH') {
      await app.run('UPDATE contacts SET notes=COALESCE(?,notes), next_followup=COALESCE(?,next_followup), last_touch=COALESCE(?,last_touch), opted_in=COALESCE(?,opted_in) WHERE id=?', body.notes ?? null, body.next_followup ?? null, body.last_touch ?? null, body.opted_in ?? null, +mm[1]);
      await app.audit(who.actor, 'contact.update', 'contact', +mm[1], body); return J(200, { ok: true });
    }
    if (path === '/api/drafts' && write) { try { return J(200, await app.createDraft(body, who.actor)); } catch (e) { return J(422, { error: e.message }); } }
    if ((mm = m(/^\/api\/drafts\/(\d+)\/to$/)) && write) { try { return J(200, await app.setDraftTo(+mm[1], body.to, who.actor, human, body)); } catch (e) { return J(422, { error: e.message }); } }
    if (path === '/api/outbox' && !write) { if (human) return J(403, { error: 'sender bots only' }); return J(200, await app.outbox()); }
    if ((mm = m(/^\/api\/drafts\/(\d+)\/sent$/)) && write) { if (human) return J(403, { error: 'sender bots only' }); try { return J(200, await app.markSent(+mm[1], body.ok !== false, body.note, who.actor, body.randy_ok === true)); } catch (e) { return J(409, { error: e.message }); } }
    if ((mm = m(/^\/api\/drafts\/(\d+)\/withdraw$/)) && write) { try { return J(200, await app.withdrawDraft(+mm[1], who.actor)); } catch (e) { return J(409, { error: e.message }); } }
    if ((mm = m(/^\/api\/drafts\/(\d+)\/(approve|reject|edit)$/)) && write) {
      // Only Randy's human session may decide a draft. A bot message is never authorization.
      if (!human) { await app.audit(who.actor, 'draft.decide.denied', 'draft', +mm[1], {}); return J(403, { error: 'only Randy can approve, edit or reject' }); }
      try { return J(200, await app.decideDraft(+mm[1], mm[2], body.body, who.actor)); } catch (e) { return J(409, { error: e.message }); }
    }
    if (path === '/api/underwrite' && write) return J(200, uw.underwrite(body));
    if (path === '/api/botkey' && write) {
      if (!human) return J(403, { error: 'only Randy can connect a bot' });
      try { return J(200, { bot: body.bot, key: await app.makeBotKey(String(body.bot)), note: 'Shown once. Copy it now.' }); } catch (e) { return J(422, { error: e.message }); }
    }
    if (path === '/api/autosend' && !write) return J(200, await app.autosendStatus());
    if (path === '/api/autosend' && write) {
      if (!human) return J(403, { error: 'only Randy can turn team sending on or off' });
      return J(200, await app.setAutosend(body.on === true, body.cap, who.actor, body.replies));
    }
    if (path === '/api/kill' && write) {
      if (!human) return J(403, { error: 'only Randy can toggle the kill switch' });
      await app.setSetting('kill', body.on ? '1' : '0'); await app.audit(who.actor, 'kill', 'settings', null, { on: !!body.on });
      return J(200, { kill: await app.killed() });
    }
    if (path === '/api/knowledge' && write) {
      const x = await app.run('INSERT INTO knowledge(title,source_tag,source_ref,source_date,is_current,body,created_at) VALUES(?,?,?,?,?,?,?)', body.title || '', body.source_tag || '', body.source_ref || '', body.source_date || '', body.is_current ?? 1, body.body || '', new Date().toISOString());
      await app.audit(who.actor, 'knowledge.add', 'knowledge', x.lastInsertRowid, { title: body.title }); return J(200, { id: x.lastInsertRowid });
    }
    if ((mm = m(/^\/api\/knowledge\/(\d+)\/note$/)) && write) { // original text is immutable; only note/current flag change
      await app.run('UPDATE knowledge SET note=COALESCE(?,note), is_current=COALESCE(?,is_current) WHERE id=?', body.note ?? null, body.is_current ?? null, +mm[1]);
      await app.audit(who.actor, 'knowledge.note', 'knowledge', +mm[1], body); return J(200, { ok: true });
    }
    if (path === '/api/training/ack' && write) { if (human) return J(403, { error: 'bots confirm their own training' }); return J(200, await app.ackTraining(who.actor)); }
    if (path === '/api/lessons/propose' && write) { if (human) return J(403, { error: 'Randy writes rules, bots propose lessons' }); try { return J(200, await app.proposeLesson(who.actor, body)); } catch (e) { return J(422, { error: e.message }); } }
    if ((mm = m(/^\/api\/lessons\/proposed\/(\d+)\/(approve|reject|retire)$/)) && write) {
      if (!human) { await app.audit(who.actor, 'lesson.decide.denied', 'lesson', +mm[1], {}); return J(403, { error: 'only Randy can approve a lesson' }); }
      try { return J(200, mm[2] === 'retire' ? await app.retireLearned(+mm[1], who.actor) : await app.decideLearned(+mm[1], mm[2] === 'approve', who.actor)); } catch (e) { return J(409, { error: e.message }); }
    }
    if (path === '/api/lessons' && write) { await app.run('INSERT INTO lessons(deal_id,lesson,author,at) VALUES(?,?,?,?)', body.deal_id ?? null, String(body.lesson || '').slice(0, 2000), who.actor, new Date().toISOString()); return J(200, { ok: true }); }
    return J(404, { error: 'no such route' });
  } catch (e) { return J(e instanceof SyntaxError ? 400 : 500, { error: e.message }); }
}
module.exports = { handle, resetRate: () => { rate.clear(); bad.clear(); } };
