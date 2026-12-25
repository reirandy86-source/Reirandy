// Label Lab share link service: stores a client proof page, serves it at a private link, collects approve / changes answers.
// Cloudflare Worker + one KV namespace (PROOFS). Secret: SHARE_KEY (only the owner's app knows it).
const DAY = 86400, TTL = 30 * DAY, MAX_HTML = 700 * 1024, MAX_ANS = 20;
const H = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow, noarchive', 'cache-control': 'no-store' };
const PAGE_CSP = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...H, 'content-type': 'application/json' } });
const html = (t, s = 200) => new Response(t, { status: s, headers: { ...H, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': PAGE_CSP } });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = n => { const b = crypto.getRandomValues(new Uint8Array(n)); let s = ''; b.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const eq = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,x-share-key,x-token', 'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS' };
const withCors = r => { const h = new Headers(r.headers); Object.entries(CORS).forEach(([k, v]) => h.set(k, v)); return new Response(r.body, { status: r.status, headers: h }); };
const formHtml = id => `<section style="max-width:900px;margin:0 auto;padding:0 16px 40px;font-family:Arial,sans-serif"><h2 style="font-size:14px;letter-spacing:.12em">YOUR ANSWER</h2><form method="post" action="/p/${id}/answer" style="background:#fff;border-radius:12px;padding:14px"><label style="display:block;margin:6px 0"><input type="radio" name="answer" value="approved" required> Approve this proof</label><label style="display:block;margin:6px 0"><input type="radio" name="answer" value="changes"> I want changes</label><input name="name" maxlength="60" placeholder="Your name" style="width:100%;padding:10px;margin:8px 0;box-sizing:border-box"><textarea name="note" maxlength="500" rows="4" placeholder="Notes (optional)" style="width:100%;padding:10px;box-sizing:border-box"></textarea><button style="margin-top:8px;padding:12px 18px;border:0;border-radius:10px;background:#15101f;color:#fff;font-weight:700">Send my answer</button></form></section>`;
export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    if (req.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }));
    try {
      if (p === '/api/proof' && req.method === 'POST') return withCors(await create(req, env, u));
      let m = p.match(/^\/api\/proof\/([\w-]{10,40})$/);
      if (m && req.method === 'DELETE') return withCors(await del(req, env, m[1]));
      m = p.match(/^\/api\/proof\/([\w-]{10,40})\/answers$/);
      if (m && req.method === 'GET') return withCors(await answers(req, env, m[1]));
      m = p.match(/^\/p\/([\w-]{10,40})$/);
      if (m && req.method === 'GET') return await view(env, m[1]);
      m = p.match(/^\/p\/([\w-]{10,40})\/answer$/);
      if (m && req.method === 'POST') return await answer(req, env, m[1]);
      if (p === '/' || p === '/health') return json({ ok: true, service: 'label-lab-share' });
      return json({ error: 'not found' }, 404);
    } catch (e) { return json({ error: 'server error' }, 500); }
  }
};
async function create(req, env, u) {
  if (!env.SHARE_KEY || !eq(req.headers.get('x-share-key'), env.SHARE_KEY)) return json({ error: 'wrong share key' }, 401);
  const body = await req.text();
  if (body.length > MAX_HTML + 2048) return json({ error: 'proof too big' }, 413);
  let j; try { j = JSON.parse(body); } catch { return json({ error: 'bad json' }, 400); }
  const t = j && j.html;
  if (typeof t !== 'string' || t.length > MAX_HTML || !/^<!doctype html>/i.test(t)) return json({ error: 'not a proof page' }, 422);
  if (/<script|javascript:|<iframe|<object|<embed|<[^>]*[\s/"']on\w+\s*=/i.test(t)) return json({ error: 'proof has active content' }, 422);
  const id = rnd(16), token = rnd(16);
  await env.PROOFS.put('p:' + id, t, { expirationTtl: TTL });
  await env.PROOFS.put('t:' + id, token, { expirationTtl: TTL });
  return json({ id, url: u.origin + '/p/' + id, delete_token: token, expires_days: 30 }, 201);
}
async function del(req, env, id) {
  const t = await env.PROOFS.get('t:' + id);
  if (!t || !eq(req.headers.get('x-token'), t)) return json({ error: 'not allowed' }, 403);
  await env.PROOFS.delete('p:' + id); await env.PROOFS.delete('t:' + id); await env.PROOFS.delete('a:' + id);
  return json({ ok: true });
}
async function answers(req, env, id) {
  const t = await env.PROOFS.get('t:' + id);
  if (!t || !eq(req.headers.get('x-token'), t)) return json({ error: 'not allowed' }, 403);
  return json({ answers: JSON.parse((await env.PROOFS.get('a:' + id)) || '[]') });
}
async function view(env, id) {
  const t = await env.PROOFS.get('p:' + id);
  if (!t) return html('<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:Arial;padding:30px"><h2>This proof is no longer available.</h2><p>Ask the designer to send a new link.</p>', 404);
  return html(t.includes('</main>') ? t.replace('</main>', formHtml(id) + '</main>') : t.replace('</body>', formHtml(id) + '</body>'));
}
async function answer(req, env, id) {
  if (!(await env.PROOFS.get('p:' + id))) return html('<!doctype html><body style="font-family:Arial;padding:30px"><h2>This proof is no longer available.</h2>', 404);
  const f = await req.formData().catch(() => null);
  const a = f && String(f.get('answer') || '');
  if (a !== 'approved' && a !== 'changes') return html('<!doctype html><body style="font-family:Arial;padding:30px"><h2>Pick approve or changes.</h2><p>Go back and try again.</p>', 422);
  const list = JSON.parse((await env.PROOFS.get('a:' + id)) || '[]');
  if (list.length >= MAX_ANS) return html('<!doctype html><body style="font-family:Arial;padding:30px"><h2>Enough answers already.</h2>', 429);
  list.push({ answer: a, name: String(f.get('name') || '').slice(0, 60), note: String(f.get('note') || '').slice(0, 500), at: new Date().toISOString() });
  await env.PROOFS.put('a:' + id, JSON.stringify(list), { expirationTtl: TTL });
  return html('<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:Arial;padding:30px"><h2>Thank you.</h2><p>Your answer (' + esc(a === 'approved' ? 'approved' : 'changes wanted') + ') was sent to the designer.</p>');
}
