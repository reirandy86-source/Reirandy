const test = require('node:test'), assert = require('node:assert');
let W; const kv = () => { const m = new Map(); return { async get(k) { return m.has(k) ? m.get(k) : null }, async put(k, v) { m.set(k, v) }, async delete(k) { m.delete(k) }, _m: m } };
const GOOD = '<!doctype html><html><body><header>x</header><main><h1>Proof</h1><img src="data:image/jpeg;base64,AAAA"></main></body></html>';
test.before(async () => { W = (await import('./worker.js')).default });
const call = (env, method, path, o = {}) => W.fetch(new Request('https://share.example' + path, { method, headers: o.headers || {}, body: o.body }), env);
const mkenv = () => ({ PROOFS: kv(), SHARE_KEY: 'k-test-123' });
const make = async (env, html = GOOD) => (await call(env, 'POST', '/api/proof', { headers: { 'x-share-key': 'k-test-123', 'content-type': 'application/json' }, body: JSON.stringify({ html }) }));
test('create needs the share key', async () => { const env = mkenv(); const r = await call(env, 'POST', '/api/proof', { headers: { 'x-share-key': 'nope' }, body: JSON.stringify({ html: GOOD }) }); assert.equal(r.status, 401); const e2 = { PROOFS: kv() }; assert.equal((await make(e2)).status, 401) });
test('create, view with locked down headers and answer form', async () => {
  const env = mkenv(), r = await make(env); assert.equal(r.status, 201); const j = await r.json(); assert.match(j.url, /\/p\/[\w-]{20,}$/);
  const v = await call(env, 'GET', new URL(j.url).pathname); assert.equal(v.status, 200); const t = await v.text();
  assert.match(t, /Proof/); assert.match(t, /action="\/p\//); assert.match(v.headers.get('content-security-policy'), /default-src 'none'/); assert.match(v.headers.get('x-robots-tag'), /noindex/); assert.equal(v.headers.get('referrer-policy'), 'no-referrer');
});
test('rejects scripts, non pages and huge pages', async () => {
  const env = mkenv();
  for (const bad of ['<!doctype html><script>alert(1)</script>', '<!doctype html><a href="javascript:x">', '<!doctype html><img onerror=x()>', '<!doctype html><body><div onclick="x()">', '<!doctype html><img/onerror=x()>', '<!doctype html><img src="a"onerror=x()>', '<!doctype html><img src=x ONERROR = "x">', 'hello']) assert.equal((await make(env, bad)).status, 422, bad);
  assert.equal((await make(env, '<!doctype html>' + 'a'.repeat(800 * 1024))).status, 413);
});
test('normal pages with meta content and words like content= are accepted', async () => { const env = mkenv(); const p = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proof</title></head><body><main><p>Configuration and contents: a=b, onboard = fine</p></main></body></html>'; assert.equal((await make(env, p)).status, 201) });
test('answers are stored and only the owner token reads them', async () => {
  const env = mkenv(), j = await (await make(env)).json(), path = new URL(j.url).pathname;
  const fd = new FormData(); fd.set('answer', 'changes'); fd.set('name', 'Sam <b>'); fd.set('note', 'Make the logo bigger');
  const r = await W.fetch(new Request('https://share.example' + path + '/answer', { method: 'POST', body: fd }), env); assert.equal(r.status, 200); assert.doesNotMatch(await r.text(), /<b>/);
  assert.equal((await call(env, 'GET', '/api/proof/' + j.id + '/answers', { headers: { 'x-token': 'wrong' } })).status, 403);
  const a = await (await call(env, 'GET', '/api/proof/' + j.id + '/answers', { headers: { 'x-token': j.delete_token } })).json(); assert.equal(a.answers.length, 1); assert.equal(a.answers[0].answer, 'changes'); assert.equal(a.answers[0].note, 'Make the logo bigger');
  const bad = new FormData(); bad.set('answer', 'maybe'); assert.equal((await W.fetch(new Request('https://share.example' + path + '/answer', { method: 'POST', body: bad }), env)).status, 422);
});
test('answer count is capped', async () => {
  const env = mkenv(), j = await (await make(env)).json(), path = new URL(j.url).pathname; let last;
  for (let i = 0; i < 22; i++) { const fd = new FormData(); fd.set('answer', 'approved'); last = (await W.fetch(new Request('https://share.example' + path + '/answer', { method: 'POST', body: fd }), env)).status }
  assert.equal(last, 429);
});
test('delete needs the token and removes everything', async () => {
  const env = mkenv(), j = await (await make(env)).json(), path = new URL(j.url).pathname;
  assert.equal((await call(env, 'DELETE', '/api/proof/' + j.id, { headers: { 'x-token': 'nope' } })).status, 403);
  assert.equal((await call(env, 'DELETE', '/api/proof/' + j.id, { headers: { 'x-token': j.delete_token } })).status, 200);
  assert.equal((await call(env, 'GET', path)).status, 404); assert.equal(env.PROOFS._m.size, 0);
});
test('unknown ids and paths 404, health ok', async () => { const env = mkenv(); assert.equal((await call(env, 'GET', '/p/doesnotexist12345')).status, 404); assert.equal((await call(env, 'GET', '/nothing')).status, 404); assert.equal((await call(env, 'GET', '/health')).status, 200) });
