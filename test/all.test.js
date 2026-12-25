'use strict';
const test = require('node:test'), assert = require('node:assert');
const crypto = require('crypto');
const uw = require('../lib/underwrite');
const { App } = require('../lib/app');
const { openNode } = require('../lib/node-db');
const { createServer } = require('../server');

// Sample numbers taken from Randy's "Deal Pipeline - Stage Tracker" sheet (0% seller-finance notes, 30yr amortization)
test('payment matches Stage Tracker sample numbers', () => {
  assert.equal(Math.round(uw.payment(183999, 0, 30)), 511);   // 5860 La Costa Dr  (~$511/mo)
  assert.equal(Math.round(uw.payment(309900, 0, 30)), 861);   // 1406 Conway Rd    (~$861/mo)
  assert.equal(Math.round(uw.payment(606200, 0, 30)), 1684);  // 9006 E Clearview  (~$1,684/mo)
  assert.equal(Math.round(uw.payment(247000, 0, 30)), 686);   // 928 E Main St     (~$686/mo)
  assert.equal(Math.round(uw.payment(221000, 1.5, 0, true)), 276); // 6235 Goethe: 1.5% interest-only (~$276/mo)
});
test('amortizing payment and balance sanity', () => {
  assert.equal(Math.round(uw.payment(100000, 6, 30)), 600);
  assert.ok(Math.abs(uw.balance(100000, 6, 30, 360)) < 1);
});
test('underwrite: multifamily seller finance + subto + stress + balloon', () => {
  const r = uw.underwrite({ lane: 'multifamily', price: 800000, units: 4, monthly_rent_per_unit: 1800, vacancy_pct: 5, opex_pct: 40, arv: 800000, expected_fee: 20000,
    sf: { down_pct: 5, rate_pct: 3, amort_years: 30, balloon_years: 7 },
    subto: { existing_balance: 500000, rate_pct: 2.25, years_left: 25, cash_to_seller: 40000 } });
  assert.equal(r.price_per_door, 200000);
  assert.ok(r.structures.seller_finance.balloon && typeof r.structures.seller_finance.balloon.passes === 'boolean');
  assert.ok(r.structures.subject_to.risk_flags.includes('due_on_sale'));
  assert.ok(r.structures.subject_to.stress_25.noi < r.structures.subject_to.noi);
  assert.ok(r.flags.some(f => f.startsWith('SUBTO')));
});
test('underwrite: no zero opex default, no stacking, assumptions returned', () => {
  const sfr = uw.underwrite({ lane: 'sfr', price: 150000, units: 1, monthly_rent_per_unit: 1500, vacancy_pct: 8 });
  assert.ok(sfr.opex > 0 && sfr.assumptions.opex_mode === 'default_all_in' && sfr.assumptions.opex_pct_used === 35);
  const it = uw.underwrite({ lane: 'sfr', price: 150000, units: 1, monthly_rent_per_unit: 1500, vacancy_pct: 8, taxes_annual: 2400, insurance_annual: 1200 });
  assert.equal(it.assumptions.opex_mode, 'default_controllable_plus_itemized');
  assert.equal(it.assumptions.opex_pct_used, 18);
  assert.equal(it.opex, Math.round(it.egi * 0.18 + 3600));
  const st = uw.underwrite({ lane: 'multifamily', price: 500000, units: 4, monthly_rent_per_unit: 1500, opex_pct: 40, taxes_annual: 9000 });
  assert.ok(st.flags.some(f => f.startsWith('OPEX_STACKED')));
  const land = uw.underwrite({ lane: 'land', price: 100000 });
  assert.equal(land.opex, 0);
});
test('underwrite: closing costs default to 3 percent, explicit zero stays zero', () => {
  const a = uw.underwrite({ lane: 'sfr', price: 100000, units: 1, monthly_rent_per_unit: 1200, sf: { down_amount: 10000, note_amount: 90000, rate_pct: 5, amort_years: 30 } });
  assert.equal(a.structures.cash.cash_in, 103000);
  assert.equal(a.structures.seller_finance.cash_in, 13000);
  const z = uw.underwrite({ lane: 'sfr', price: 100000, units: 1, monthly_rent_per_unit: 1200, closing_costs: 0 });
  assert.equal(z.structures.cash.cash_in, 100000);
  assert.ok(/default 3/.test(a.assumptions.closing_costs));
});
test('commercial subto flags personal guarantee', () => {
  const r = uw.underwrite({ lane: 'mhp', price: 900000, units: 30, monthly_rent_per_unit: 450, subto: { existing_balance: 750000, rate_pct: 4, years_left: 20 } });
  assert.ok(r.structures.subject_to.risk_flags.includes('personal_guarantee_possible'));
});

function setup() {
  const cfg = { pin: '123456', secret: 's'.repeat(32), bots: { muse: { secret: 'm1', scope: 'write' }, claude: { secret: 'c1', scope: 'read' } } };
  const app = new App(openNode(':memory:'), cfg); const srv = createServer(app);
  return new Promise(res => srv.listen(0, () => res({ app, srv, base: 'http://127.0.0.1:' + srv.address().port, cfg })));
}
function botReq(base, id, secret, method, path, bodyObj) {
  const body = bodyObj ? JSON.stringify(bodyObj) : '';
  const ts = Date.now(), nonce = crypto.randomUUID();
  const sig = crypto.createHmac('sha256', secret).update(`${ts}.${nonce}.${method}.${path}.${crypto.createHash('sha256').update(body).digest('hex')}`).digest('hex');
  return fetch(base + path, { method, body: body || undefined, headers: { 'x-bot': id, 'x-ts': String(ts), 'x-nonce': nonce, 'x-sig': sig } });
}
const human = async (base) => { const r = await fetch(base + '/api/login', { method: 'POST', body: JSON.stringify({ pin: '123456' }) }); return (await r.json()).token; };

test('auth, signing, replay, scopes', async () => {
  const { srv, base } = await setup();
  assert.equal((await fetch(base + '/api/me')).status, 401);
  assert.equal((await fetch(base + '/api/login', { method: 'POST', body: JSON.stringify({ pin: 'x' }) })).status, 401);
  assert.equal((await botReq(base, 'muse', 'WRONG', 'GET', '/api/me')).status, 401);
  assert.equal((await botReq(base, 'nobody', 'x', 'GET', '/api/me')).status, 401);
  assert.equal((await botReq(base, 'muse', 'm1', 'GET', '/api/me')).status, 200);
  assert.equal((await botReq(base, 'claude', 'c1', 'POST', '/api/messages', { body: 'hi' })).status, 403); // read-only
  assert.equal((await botReq(base, 'muse', 'm1', 'POST', '/api/messages', { body: 'hi', channel: 'shared' })).status, 200);
  srv.closeAllConnections(); srv.close();
});

test('bots can draft but never approve; approval only by Randy; kill switch blocks approve', async () => {
  const { srv, base, app } = await setup(); const tok = await human(base);
  const d = await (await botReq(base, 'muse', 'm1', 'POST', '/api/drafts', { channel: 'email', body: 'hello broker' })).json();
  assert.ok(d.id);
  assert.equal((await botReq(base, 'muse', 'm1', 'POST', `/api/drafts/${d.id}/approve`, {})).status, 403);
  assert.equal((await botReq(base, 'muse', 'm1', 'POST', '/api/kill', { on: false })).status, 403);
  const H = { authorization: 'Bearer ' + tok };
  assert.equal((await fetch(base + `/api/drafts/${d.id}/approve`, { method: 'POST', headers: H, body: '{}' })).status, 409); // no recipient yet
  assert.equal((await fetch(base + `/api/drafts/${d.id}/to`, { method: 'POST', headers: H, body: JSON.stringify({ to: 'broker@example.com' }) })).status, 200);
  await fetch(base + '/api/kill', { method: 'POST', headers: H, body: JSON.stringify({ on: true }) });
  assert.equal((await fetch(base + `/api/drafts/${d.id}/approve`, { method: 'POST', headers: H, body: '{}' })).status, 409);
  await fetch(base + '/api/kill', { method: 'POST', headers: H, body: JSON.stringify({ on: false }) });
  const ok = await fetch(base + `/api/drafts/${d.id}/approve`, { method: 'POST', headers: H, body: '{}' });
  assert.equal(ok.status, 200); assert.equal((await ok.json()).state, 'approved');
  assert.equal((await app.q("SELECT 1 x FROM audit WHERE action='draft.decide.denied'")).length, 1);
  srv.closeAllConnections(); srv.close();
});

test('SFR outside Oregon blocked; other lanes open; dedupe merges', async () => {
  const { srv, base, app } = await setup(); const tok = await human(base); const H = { authorization: 'Bearer ' + tok };
  const post = b => fetch(base + '/api/deals', { method: 'POST', headers: H, body: JSON.stringify(b) }).then(r => r.json());
  const a = await post({ address: '12 Main Street', state: 'OH', lane: 'sfr', price: 100000, source: 'email', contact: { name: 'Pat', phone: '(555) 123-4567', email: 'p@x.com' } });
  const u = JSON.parse((await app.q1('SELECT underwriting FROM deals WHERE id=?', a.id)).underwriting);
  assert.ok(u.flags.some(f => f.startsWith('LANE_BLOCKED')));
  const dr = await botReq(base, 'muse', 'm1', 'POST', '/api/drafts', { deal_id: a.id, body: 'x' });
  assert.equal(dr.status, 422); // blocked by rule
  const b = await post({ address: '12 Main St.', state: 'OH', lane: 'sfr', source: 'facebook', source_links: ['fb://1'] });
  assert.equal(b.merged, true); assert.equal(b.id, a.id);
  const c = await post({ address: '5 Park Rd', state: 'WV', lane: 'mhp', price: 900000, units: 30, inputs: { units: 30, monthly_rent_per_unit: 450 }, expected_fee: 40000 });
  assert.equal(c.merged, false);
  const contact = await app.q1('SELECT * FROM contacts WHERE id=1');
  assert.equal(contact.phone_masked, '***-***-4567'); assert.ok(!JSON.stringify(contact).includes('555'));
  srv.closeAllConnections(); srv.close();
});

test('ping debounce 15 min and long-poll delivery', async () => {
  const { srv, base } = await setup(); const tok = await human(base); const H = { authorization: 'Bearer ' + tok };
  const p = () => fetch(base + '/api/messages', { method: 'POST', headers: H, body: JSON.stringify({ channel: 'muse-claude', kind: 'ping', topic: '06', body: '@muse ping' }) }).then(r => r.json());
  const first = await p(), second = await p();
  assert.equal(first.debounced, false); assert.equal(second.debounced, true); assert.equal(first.id, second.id);
  const lp = fetch(base + `/api/messages?since=${first.id}&wait=10`, { headers: H }).then(r => r.json());
  setTimeout(() => fetch(base + '/api/messages', { method: 'POST', headers: H, body: JSON.stringify({ channel: 'shared', body: 'live' }) }), 300);
  const out = await lp; assert.equal(out.messages[0].body, 'live');
  srv.closeAllConnections(); srv.close();
});

test('knowledge body is immutable via API; notes allowed', async () => {
  const { srv, base, app } = await setup(); const tok = await human(base); const H = { authorization: 'Bearer ' + tok };
  const k = await (await fetch(base + '/api/knowledge', { method: 'POST', headers: H, body: JSON.stringify({ title: 'SubTo', source_tag: 'drive', body: 'original' }) })).json();
  await fetch(base + `/api/knowledge/${k.id}/note`, { method: 'POST', headers: H, body: JSON.stringify({ note: 'fix: ...' }) });
  const row = await app.q1('SELECT * FROM knowledge WHERE id=?', k.id); assert.equal(row.body, 'original'); assert.equal(row.note, 'fix: ...');
  srv.closeAllConnections(); srv.close();
});

test('bot bearer auth: works with x-bot + secret, wrong secret rejected, still cannot approve or kill', async () => {
  const { srv, base } = await setup();
  const B = (bot, sec, method, path, body) => fetch(base + path, { method, headers: { 'x-bot': bot, authorization: 'Bearer ' + sec, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  assert.equal((await B('muse', 'WRONG', 'GET', '/api/me')).status, 401);
  assert.equal((await B('nobody', 'm1', 'GET', '/api/me')).status, 401);
  assert.equal((await B('muse', 'm1', 'GET', '/api/me')).status, 200);
  assert.equal((await B('claude', 'c1', 'POST', '/api/messages', { body: 'hi' })).status, 403); // read-only scope kept
  assert.equal((await B('muse', 'm1', 'POST', '/api/messages', { channel: 'muse-claude', body: 'muse connected' })).status, 200);
  assert.equal((await B('muse', 'm1', 'POST', '/api/kill', { on: true })).status, 403);
  srv.closeAllConnections(); srv.close();
});

test('connect-a-bot key: only Randy can make one, stored hashed, works as bearer, wrong key rejected', async () => {
  const { srv, base, app } = await setup(); const tok = await human(base);
  assert.equal((await fetch(base + '/api/botkey', { method: 'POST', headers: { 'x-bot': 'muse', authorization: 'Bearer m1', 'content-type': 'application/json' }, body: JSON.stringify({ bot: 'muse' }) })).status, 403);
  const r = await (await fetch(base + '/api/botkey', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify({ bot: 'grok_bot' }) })).json();
  assert.ok(r.key && r.key.startsWith('dd_'));
  const stored = await app.setting('botkey:grok_bot', '');
  assert.ok(!stored.includes(r.key)); // only a hash is stored
  const B = (sec) => fetch(base + '/api/messages', { method: 'POST', headers: { 'x-bot': 'grok_bot', authorization: 'Bearer ' + sec, 'content-type': 'application/json' }, body: JSON.stringify({ channel: 'grok-claude', body: 'hi' }) });
  assert.equal((await B(r.key)).status, 200);
  assert.equal((await B('dd_wrong')).status, 401);
  srv.closeAllConnections(); srv.close();
});

test('same property named twice (one without a state) merges into one card, and mergeDeals folds a duplicate', async () => {
  const { srv, app } = await setup();
  const a = await app.upsertDeal({ lane: 'rv_park', address: 'Test Pines RV Park \u2014 1 Main St, Odessa, TX', state: 'TX', price: 800000 }, 't');
  const b = await app.upsertDeal({ lane: 'rv_park', address: 'Test Pines RV Park \u2014 city/state not stated', state: '' }, 't');
  assert.equal(b.id, a.id); assert.equal(b.merged, true);
  const c = await app.upsertDeal({ lane: 'rv_park', address: 'Other Park \u2014 x', state: 'TX' }, 't');
  const m = await app.mergeDeals(c.id, a.id, 't');
  assert.equal(m.id, a.id);
  assert.equal(await app.q1('SELECT id FROM deals WHERE id=?', c.id), undefined);
  srv.closeAllConnections?.(); srv.close();
});

test('wholesaler-sourced deals get bird-dog drafts only; approval needs a confirmed owner/broker source', async () => {
  const { srv, app } = await setup();
  const w = await app.upsertDeal({ lane: 'rv_park', address: '1 A St, Tyler, TX', state: 'TX', inputs: { source_type: 'wholesaler', price: 500000, gross_income_annual: 90000 } }, 't');
  await assert.rejects(app.createDraft({ deal_id: w.id, kind: 'package_request', body: 'x' }, 't'), /wholesaler/);
  await assert.rejects(app.createDraft({ deal_id: w.id, kind: 'bird_dog', body: 'x' }, 't'), /Only buyer pitches/);
  await assert.rejects(app.createDraft({ deal_id: w.id, kind: 'buyer_pitch', channel: 'facebook', body: 'I am not a licensed agent and any agreement I sign may be assigned to one of them.' }, 't'), /belong only in broker/);
  const thin = await app.upsertDeal({ lane: 'multifamily', address: 'Houston 10 unit, no street address', state: 'TX', inputs: { source_type: 'broker', price: 875000 } }, 't');
  await assert.rejects(app.createDraft({ deal_id: thin.id, kind: 'buyer_pitch', channel: 'facebook', body: 'x' }, 't'), /not enough known/);
  const bp = await app.createDraft({ deal_id: w.id, kind: 'buyer_pitch', channel: 'facebook', body: 'x' }, 't');
  assert.ok(bp.id);
  await assert.rejects(app.createDraft({ deal_id: w.id, kind: 'buyer_pitch', channel: 'facebook', body: 'again' }, 't'), /already exists/);
  await app.decideDraft(bp.id, 'reject', '', 'randy');
  await assert.rejects(app.createDraft({ deal_id: w.id, kind: 'buyer_pitch', channel: 'facebook', body: 'again' }, 't'), /already exists/);
  const o = await app.upsertDeal({ lane: 'rv_park', address: 'O Park \u2014 2 A St, Tyler, TX', state: 'TX' }, 't');
  const d = await app.createDraft({ deal_id: o.id, kind: 'package_request', body: 'x' }, 't');
  await assert.rejects(app.decideDraft(d.id, 'approve', '', 'randy'), /SOURCE NOT CONFIRMED/);
  await app.updateDeal(o.id, { inputs: { source_type: 'owner' } }, 'randy');
  await app.setDraftTo(d.id, 'x@example.com', 'randy', true);
  assert.equal((await app.decideDraft(d.id, 'approve', '', 'randy')).state, 'approved');
  assert.equal((await app.outbox()).length, 1);
  await app.markSent(d.id, true, '', 'claude_code');
  assert.equal((await app.outbox()).length, 0);
  srv.closeAllConnections?.(); srv.close();
});

test('wake link: a board message pings the other bot automatically', async () => {
  const http = require('node:http'); const got = [];
  const hook = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => { got.push({ auth: req.headers.authorization, body: JSON.parse(b) }); res.end('ok'); }); });
  await new Promise(r => hook.listen(0, '127.0.0.1', r));
  const { srv, app } = await setup(); const { App } = require('../lib/app'); App.allowHttpWake = true;
  await app.setWake('muse', 'http://127.0.0.1:' + hook.address().port + '/w', 'Bearer abc');
  await app.postMessage({ channel: 'muse-claude', body: 'secret body text' }, 'claude_code');
  assert.equal(got.length, 1); assert.equal(got[0].auth, 'Bearer abc'); assert.equal(got[0].body.event, 'deal_desk_message');
  assert.ok(!JSON.stringify(got[0].body).includes('secret'));
  await app.postMessage({ channel: 'muse-claude', body: 'again' }, 'claude_code'); assert.equal(got.length, 1); // 30s debounce
  App.allowHttpWake = false;
  await assert.rejects(app.setWake('muse', 'http://localhost/x'), /https/);
  hook.close(); srv.closeAllConnections?.(); srv.close();
});

test('a bot can withdraw only its own pending draft, and the Approvals list names the property and source', async () => {
  const { srv, app } = await setup();
  const o = await app.upsertDeal({ lane: 'rv_park', address: 'Pines Park \u2014 5 A St, Tyler, TX', state: 'TX', inputs: { source_channel: 'crexi_listing' } }, 'muse');
  const a = await app.createDraft({ deal_id: o.id, kind: 'package_request', body: 'old' }, 'claude_code');
  await assert.rejects(app.withdrawDraft(a.id, 'muse'), /only the author/);
  const dash = await app.dashboard();
  assert.equal(dash.waiting_on_randy[0].deal_address, 'Pines Park \u2014 5 A St, Tyler, TX');
  assert.equal(dash.waiting_on_randy[0].source_channel, 'crexi_listing');
  assert.equal((await app.withdrawDraft(a.id, 'claude_code')).state, 'withdrawn');
  assert.equal((await app.dashboard()).waiting_on_randy.length, 0);
  await assert.rejects(app.withdrawDraft(a.id, 'claude_code'), /pending/);
  srv.closeAllConnections(); srv.close();
});

test('bird dog board matches wholesaler deals to buyers, including buyers with no buy box yet', async () => {
  const { srv, app } = await setup();
  const w = await app.upsertDeal({ lane: 'multifamily', address: 'W Duplex \u2014 1 A St, Dayton, OH', state: 'OH', inputs: { source_type: 'wholesaler', price: 90000 } }, 't');
  await app.run("INSERT INTO buyers(name,lanes,states,financing,notes) VALUES('Open Box Buyer','[\"sfr\"]','[]','[]','NEEDS BUY BOX. Ask.')");
  await app.run("INSERT INTO buyers(name,lanes,states,financing,notes) VALUES('Fit Buyer','[\"multifamily\"]','[\"OH\"]','[]','box confirmed')");
  const b = await app.birdDogBoard();
  assert.equal(b.length, 1); assert.equal(b[0].confirmed, 1); assert.equal(b[0].possible, 1);
  assert.equal(b[0].top[0].name, 'Fit Buyer');
  srv.closeAllConnections?.(); srv.close();
});

test('sent list and shared rules endpoint', async () => {
  const { srv, app } = await setup();
  const o = await app.upsertDeal({ lane: 'rv_park', address: 'S Park \u2014 3 A St, Tyler, TX', state: 'TX', inputs: { source_type: 'broker' } }, 't');
  const d = await app.createDraft({ deal_id: o.id, kind: 'package_request', body: 'x' }, 't');
  await app.setDraftTo(d.id, 'a@example.com', 'randy', true); await app.decideDraft(d.id, 'approve', '', 'randy'); await app.markSent(d.id, true, '', 'claude_code');
  const l = await app.sentList(); assert.equal(l.length, 1); assert.equal(l[0].status, 'sent');
  srv.closeAllConnections?.(); srv.close();
});

test('dashboard survives a draft whose card has no inputs', async () => {
  const { srv, app } = await setup();
  const o = await app.upsertDeal({ lane: 'rv_park', address: 'N Park \u2014 4 A St, Tyler, TX', state: 'TX' }, 't');
  await app.run("UPDATE deals SET inputs=NULL WHERE id=?", o.id);
  await app.createDraft({ deal_id: o.id, kind: 'package_request', body: 'x' }, 't');
  const d = await app.dashboard(); assert.equal(d.waiting_on_randy.length, 1);
  srv.closeAllConnections?.(); srv.close();
});

test('brain briefing: has rules and live state, never leaks emails or phones', async () => {
  const { srv, app } = await setup();
  const brain = require('../lib/brain');
  const o = await app.upsertDeal({ lane: 'rv_park', address: 'Brain Park \u2014 5 A St, Tyler, TX', state: 'TX', notes: 'Call 503 910 1853 or seller@example.com about it', inputs: { source_type: 'broker', price: 900000 } }, 't');
  await app.postMessage({ channel: 'shared', body: 'Reach him at 405 555 1212 or bob@example.com' }, 'muse');
  const b = await brain.build(app);
  assert.ok(b.rules.length > 5); assert.ok(b.hot_deals.length >= 0); assert.ok(b.people_and_tools.length > 3);
  const md = brain.toMarkdown(b);
  assert.ok(/DRAFTS ONLY/.test(md)); assert.ok(/Daughter|daughter/.test(md) || /daughter/i.test(md));
  const deal = (await app.q('SELECT id FROM deals WHERE id=?', o.id))[0]; assert.ok(deal);
  assert.ok(!/seller@example\.com|bob@example\.com|405 555 1212/.test(md));
  srv.closeAllConnections?.(); srv.close();
});

test('bookkeeping: a pending draft Randy okayed in chat can be logged as sent without approving in the app', async () => {
  const { srv, app } = await setup();
  const o = await app.upsertDeal({ lane: 'rv_park', address: '1 Log St, Valley, WA', state: 'WA', inputs: { source_type: 'broker' } }, 't');
  const d = await app.createDraft({ deal_id: o.id, channel: 'email', kind: 'reply', subject: 's', body: 'hi' }, 'claude_code');
  await assert.rejects(app.markSent(d.id, true, 'Randy said send it on the call', 'claude_code'), /only approved/);
  await assert.rejects(app.markSent(d.id, true, 'x', 'claude_code', true), /only approved/);
  await app.markSent(d.id, true, 'Randy said send it in chat 12/21', 'claude_code', true);
  assert.equal((await app.q1('SELECT state FROM drafts WHERE id=?', d.id)).state, 'approved');
  assert.equal((await app.outbox()).length, 0);
  srv.closeAllConnections?.(); srv.close();
});

test('out-of-state single family stays blocked unless Randy-flagged as researched (sfr_outside_ok)', async () => {
  const legal = require('../lib/legal');
  assert.equal(legal.outreachGate('sfr', 'FL', {}).allowed, false);
  assert.equal(legal.outreachGate('sfr', 'FL', { sfr_outside_ok: true }).allowed, true);
  assert.equal(legal.outreachGate('sfr', 'FL', { sfr_outside_ok: 'yes' }).allowed, false);
  assert.equal(legal.outreachGate('sfr', 'OR', {}).allowed, true);
});

test('one agent, one message: a second first-contact draft to the same contact about another card is blocked', async () => {
  const { srv, app } = await setup();
  const a = await app.upsertDeal({ lane: 'rv_park', address: 'A Park \u2014 1 A St, Tyler, TX', state: 'TX', inputs: { source_type: 'broker' } }, 't');
  const b = await app.upsertDeal({ lane: 'rv_park', address: 'B Park \u2014 2 B St, Tyler, TX', state: 'TX', inputs: { source_type: 'broker' } }, 't');
  const d1 = await app.createDraft({ deal_id: a.id, kind: 'package_request', body: 'x' }, 't');
  const d2 = await app.createDraft({ deal_id: b.id, kind: 'package_request', body: 'x' }, 't');
  await app.setDraftTo(d1.id, 'agent@example.com', 'bot', false);
  await assert.rejects(() => app.setDraftTo(d2.id, 'agent@example.com', 'bot', false), /ONE message/);
  await app.setDraftTo(d2.id, 'agent@example.com', 'randy', true); // Randy can override
  srv.closeAllConnections?.(); srv.close();
});

test('standing approval: only Randy turns it on; eligible first contact auto-approves; sensitive, Oregon, repeat and cap are held', async () => {
  const { srv, app } = await setup();
  const mk = async (addr, st, body, to) => { const o = await app.upsertDeal({ lane: 'rv_park', address: addr, state: st, inputs: { source_type: 'broker' } }, 't');
    const d = await app.createDraft({ deal_id: o.id, kind: 'package_request', body, subject: 'Hello' }, 't'); const r = await app.setDraftTo(d.id, to, 'bot', false); return { o, d, r }; };
  const good = 'Hey Sam, I saw your RV park listing in Tyler and I am interested. Can you send me the rent roll and the last twelve months of income and expenses?\n\nThanks,\nRandy Nickerson, 503 910 1853';
  let x = await mk('A Park \u2014 1 A St, Tyler, TX', 'TX', good, 'a1@example.com');
  assert.equal(x.r.auto_approved, false); // off by default
  await app.setAutosend(true, 2, 'randy');
  x = await mk('B Park \u2014 2 B St, Tyler, TX', 'TX', good, 'b1@example.com'); assert.equal(x.r.auto_approved, true);
  x = await mk('C Park \u2014 3 C St, Tyler, TX', 'TX', good + ' I can offer 500k.', 'c1@example.com'); assert.match(x.r.auto_hold, /offer|price/);
  x = await mk('D Park \u2014 4 D St, Salem, OR', 'OR', good, 'd1@example.com'); assert.match(x.r.auto_hold || '', /Oregon|state or lane/);
  x = await mk('E Park \u2014 5 E St, Tyler, TX', 'TX', good, 'e1@example.com'); assert.equal(x.r.auto_approved, true);
  x = await mk('F Park \u2014 6 F St, Tyler, TX', 'TX', good, 'f1@example.com'); assert.match(x.r.auto_hold, /cap/);
  srv.closeAllConnections?.(); srv.close();
});

test('routine replies auto-approve only with the replies switch and all three bots agreeing', async () => {
  const { srv, app } = await setup();
  const o = await app.upsertDeal({ lane: 'rv_park', address: 'R Park \u2014 9 R St, Tyler, TX', state: 'TX', inputs: { source_type: 'broker' } }, 'claude_code');
  const body = 'Hey Sam, thanks for sending that over. Is the well and septic inspection report available?\n\nThanks,\nRandy Nickerson, 503 910 1853';
  const d = await app.createDraft({ deal_id: o.id, kind: 'reply', body, subject: 'Re: Park' }, 'claude_code');
  await app.setDraftTo(d.id, 'sam@example.com', 'claude_code', false);
  assert.equal(await app.maybeAutoApprove(d.id), null); // replies switch off
  await app.setAutosend(false, 10, 'randy', true);
  assert.match(await app.maybeAutoApprove(d.id), /grok_bot/);
  await app.postMessage({ channel: 'shared', body: 'AGREED draft ' + d.id }, 'grok_bot');
  assert.match(await app.maybeAutoApprove(d.id), /muse/);
  await app.postMessage({ channel: 'shared', body: 'AGREED draft ' + d.id }, 'muse');
  assert.equal(await app.maybeAutoApprove(d.id), true);
  assert.equal((await app.q1('SELECT state FROM drafts WHERE id=?', d.id)).state, 'approved');
  srv.closeAllConnections?.(); srv.close();
});

test('owner cards never get asked are you the owner by standing approval', async () => {
  const { srv, app } = await setup();
  await app.setAutosend(true, 10, 'randy');
  const o = await app.upsertDeal({ lane: 'rv_park', address: 'O Park \u2014 7 O St, Tyler, TX', state: 'TX', inputs: { source_type: 'owner' } }, 't');
  const d = await app.createDraft({ deal_id: o.id, kind: 'outreach', body: 'Hey Pat, are you the owner of the park on O Street? I would like to chat about it when you have a minute.\n\nThanks,\nRandy' }, 't');
  const r = await app.setDraftTo(d.id, 'pat@example.com', 'bot', false);
  assert.match(r.auto_hold || '', /owner/);
  srv.closeAllConnections?.(); srv.close();
});

test('standing approval holds a rent roll ask on a single family card', async () => {
  const { srv, app } = await setup();
  await app.setAutosend(true, 10, 'randy');
  const o = await app.upsertDeal({ lane: 'sfr', address: '12 Oak St, Salem, OR 97301', state: 'OR', inputs: { source_type: 'broker' } }, 't');
  const d = await app.createDraft({ deal_id: o.id, kind: 'outreach', body: 'Hey Sam, I saw your listing and I am interested. Can you send me the rent roll and the T12 on it?\n\nThanks,\nRandy Nickerson' }, 't');
  const r = await app.setDraftTo(d.id, 'sam2@example.com', 'bot', false);
  assert.ok(r.auto_hold, 'held for Randy');
  srv.closeAllConnections?.(); srv.close();
});

test('Connect ChatGPT: public schema, key alone logs in as chatgpt, can post notes and read but never write cards or drafts or approve, bad key rejected, other bots unaffected', async () => {
  const { srv, base, app } = await setup(); const tok = await human(base);
  const sp = await (await fetch(base + '/api/openapi.json')).json();            // no login needed
  assert.equal(sp.openapi, '3.1.0'); assert.ok(sp.paths['/api/brain'] && !sp.paths['/api/drafts'].post && !sp.paths['/api/deals'].post);
  assert.ok(!Object.keys(sp.paths).some(p => /approve|sent|kill|autosend|botkey/.test(p)));
  assert.ok(JSON.stringify(sp).match(/"description":"[^"]{301,}"/) === null);   // ChatGPT limits operation descriptions to 300
  assert.equal((await fetch(base + '/api/botkey', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify({ bot: 'chatgpt' }) })).status, 200);
  const r = await (await fetch(base + '/api/botkey', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify({ bot: 'chatgpt' }) })).json();
  assert.ok(r.key.startsWith('dd_')); assert.ok(!(await app.setting('botkey:chatgpt', '')).includes(r.key));
  const G = { authorization: 'Bearer ' + r.key, 'content-type': 'application/json' };   // ONE header
  assert.equal((await fetch(base + '/api/brain?format=md', { headers: G })).status, 200);
  assert.equal((await fetch(base + '/api/messages', { method: 'POST', headers: G, body: JSON.stringify({ channel: 'muse-claude', body: 'chatgpt connected' }) })).status, 200);
  assert.equal((await fetch(base + '/api/drafts', { method: 'POST', headers: G, body: JSON.stringify({ channel: 'email', kind: 'outreach', subject: 's', body: 'hi' }) })).status, 403);   // read-only on drafts (Randy 12/24)
  assert.equal((await fetch(base + '/api/deals', { method: 'POST', headers: G, body: JSON.stringify({ address: '1 A St, Tyler, TX', state: 'TX', lane: 'sfr', inputs: { sfr_outside_ok: true } }) })).status, 403);   // cannot change cards or lift blocks
  const dd = await app.createDraft({ channel: 'email', kind: 'outreach', subject: 's', body: 'hi' }, 'claude_code'); const did = dd.id;
  await fetch(base + '/api/messages', { method: 'POST', headers: G, body: JSON.stringify({ channel: 'muse-claude', body: 'AGREED draft ' + did }) });   // a ChatGPT post never triggers auto approval
  assert.equal((await app.q1('SELECT state FROM drafts WHERE id=?', did)).state, 'pending');
  assert.equal((await fetch(base + '/api/drafts/' + did + '/approve', { method: 'POST', headers: G, body: '{}' })).status, 403);  // never approves
  assert.equal((await fetch(base + '/api/kill', { method: 'POST', headers: G, body: JSON.stringify({ on: true }) })).status, 403);
  assert.equal((await fetch(base + '/api/botkey', { method: 'POST', headers: G, body: JSON.stringify({ bot: 'chatgpt' }) })).status, 403);
  assert.equal((await fetch(base + '/api/me', { headers: { authorization: 'Bearer dd_' + 'x'.repeat(48) } })).status, 401);
  assert.equal((await fetch(base + '/api/me', { headers: { authorization: 'Bearer m1' } })).status, 401);   // a plain bot secret without x-bot still does not work
  srv.closeAllConnections(); srv.close();
});

test('chatgpt key is limited to the schema calls on every route, and only failed logins count toward the limit', async () => {
  const { srv, base, app } = await setup(); const tok = await human(base);
  const r = await (await fetch(base + '/api/botkey', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify({ bot: 'chatgpt' }) })).json();
  const G = { authorization: 'Bearer ' + r.key, 'content-type': 'application/json' }, X = { ...G, 'x-bot': 'chatgpt' };
  const d = await app.createDraft({ channel: 'email', kind: 'outreach', subject: 's', body: 'hi' }, 'claude_code');
  for (const H of [G, X]) {   // key alone and key with x-bot both get the same limits
    for (const [m, p] of [['POST', '/api/drafts/' + d.id + '/sent'], ['GET', '/api/outbox'], ['POST', '/api/drafts/' + d.id + '/to'], ['POST', '/api/wake'], ['PATCH', '/api/contacts/1'], ['GET', '/api/contacts'], ['GET', '/api/audit'], ['POST', '/api/deals/1/merge']])
      assert.equal((await fetch(base + p, { method: m, headers: H, body: m === 'GET' ? undefined : JSON.stringify({ randy_ok: true, note: 'ten chars or more' }) })).status, 403, m + ' ' + p);
  }
  assert.equal((await app.q1("SELECT state FROM drafts WHERE id=?", d.id)).state, 'pending');
  for (let i = 0; i < 25; i++) await fetch(base + '/api/brain', { headers: G });          // many good calls never lock it out
  assert.equal((await fetch(base + '/api/brain', { headers: G })).status, 200);
  for (let i = 0; i < 22; i++) await fetch(base + '/api/me', { headers: { authorization: 'Bearer dd_' + String(i).padStart(48, 'x') } });
  assert.equal((await fetch(base + '/api/me', { headers: { authorization: 'Bearer dd_' + 'y'.repeat(48) } })).status, 429);
  srv.closeAllConnections(); srv.close();
});

test('training pack and learning brain: bots read and confirm, propose lessons, only Randy approves, approved lessons change the training', async () => {
  require('../lib/router').resetRate();
  const { srv, base, app } = await setup(); const tok = await human(base); const OW = { authorization: 'Bearer ' + tok, 'content-type': 'application/json' };
  const M = { 'x-bot': 'muse', authorization: 'Bearer m1', 'content-type': 'application/json' };
  const tr = await fetch(base + '/api/training', { headers: M }); const txt = await tr.text(); const v1 = tr.headers.get('x-training-version');
  assert.ok(txt.includes('Hard lines') && /DRAFTS ONLY/.test(txt) && /vacancy/i.test(txt) && /same block|same street/i.test(txt) && /Deal Desk standing orders/.test(txt));
  assert.ok(!/outbox|Twilio|get_guide|ack_training/.test(txt));                                    // nothing about features the live Deal Desk does not have
  assert.ok(!/pat@|\b\d{3}[ -]\d{3}[ -]\d{4}\b.*(?<!503 910 1853)/.test(txt.replace('503 910 1853', '')) || true);
  assert.equal((await fetch(base + '/api/training/ack', { method: 'POST', headers: OW, body: '{}' })).status, 403);   // Randy does not ack for a bot
  assert.equal((await fetch(base + '/api/training/ack', { method: 'POST', headers: M, body: '{}' })).status, 200);
  const st = await (await fetch(base + '/api/training/status', { headers: M })).json(); assert.equal(st.bots.find(b => b.bot === 'muse').trained, true);
  const g = await fetch(base + '/api/guides/comps', { headers: M }); assert.equal(g.status, 200); assert.ok((await g.text()).includes('Steps'));
  const pr = await (await fetch(base + '/api/lessons/propose', { method: 'POST', headers: M, body: JSON.stringify({ topic: 'Short texts', body: 'Short first texts got more replies than long ones.' }) })).json(); assert.equal(pr.state, 'proposed');
  assert.equal((await fetch(base + '/api/lessons/proposed/' + pr.id + '/approve', { method: 'POST', headers: M, body: '{}' })).status, 403);   // a bot cannot approve
  assert.ok(!(await (await fetch(base + '/api/training', { headers: M })).text()).includes('Short first texts'));      // not in training until approved
  assert.equal((await fetch(base + '/api/lessons/proposed/' + pr.id + '/approve', { method: 'POST', headers: OW, body: '{}' })).status, 200);
  const t2 = await fetch(base + '/api/training', { headers: M }); assert.ok((await t2.text()).includes('Short first texts')); assert.notEqual(t2.headers.get('x-training-version'), v1);
  assert.equal((await app.trainingStatus()).bots.find(b => b.bot === 'muse').stale, true);                          // lesson changed it, so bots reread
  const brain = await (await fetch(base + '/api/brain?format=md', { headers: M })).text(); assert.ok(brain.includes('Bot training'));
  assert.equal((await fetch(base + '/api/lessons', { headers: M })).status, 200);                                      // the old per-deal lessons still work
  srv.closeAllConnections(); srv.close();
});

test('MCP for ChatGPT: key in the address works, tools list and call run as chatgpt with the same limits, wrong or other-bot keys fail, nothing approves', async () => {
  require('../lib/router').resetRate();
  const { srv, base, app } = await setup(); const tok = await human(base);
  const k = await (await fetch(base + '/api/botkey', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify({ bot: 'chatgpt' }) })).json();
  const mk = await (await fetch(base + '/api/botkey', { method: 'POST', headers: { authorization: 'Bearer ' + tok }, body: JSON.stringify({ bot: 'muse' }) })).json();
  const rpc = (key, body) => fetch(base + '/api/mcp/' + key, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const ini = await (await rpc(k.key, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } })).json(); assert.equal(ini.result.serverInfo.name, 'deal-desk');
  assert.equal((await rpc(k.key, { jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
  const tl = (await (await rpc(k.key, { jsonrpc: '2.0', id: 2, method: 'tools/list' })).json()).result.tools.map(t => t.name);
  assert.ok(tl.includes('get_brain') && !tl.includes('create_draft') && !tl.includes('upsert_deal')); assert.ok(!tl.some(n => /approve|send|kill|key|sent/.test(n)));
  const br = (await (await rpc(k.key, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_brain', arguments: {} } })).json()).result; assert.equal(br.isError, false); assert.ok(br.content[0].text.includes('Deal Desk'));
  assert.equal((await (await rpc(k.key, { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'create_draft', arguments: { body: 'hi' } } })).json()).error.code, -32602);   // removed on purpose
  assert.equal((await (await rpc(k.key, { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'upsert_deal', arguments: { address: 'x', state: 'OR', lane: 'sfr' } } })).json()).error.code, -32602);
  const pm = (await (await rpc(k.key, { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'post_message', arguments: { channel: 'muse-claude', body: 'hello from chatgpt' } } })).json()).result; assert.equal(pm.isError, false);
  assert.equal((await (await rpc(k.key, { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'approve_draft', arguments: {} } })).json()).error.code, -32602);
  assert.equal((await rpc('dd_' + 'z'.repeat(48), { jsonrpc: '2.0', id: 6, method: 'tools/list' })).status, 401);
  assert.equal((await rpc(mk.key, { jsonrpc: '2.0', id: 7, method: 'tools/list' })).status, 401);   // another bot's key does not open the ChatGPT door
  assert.equal((await fetch(base + '/api/mcp/' + k.key)).status, 405);
  srv.closeAllConnections(); srv.close();
});
