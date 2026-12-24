'use strict';
const { sha256Hex, hmacHex, ctEqual } = require('./crypto');
const uw = require('./underwrite');
const legal = require('./legal');

const STAGES = ['Lead In', 'Comps & Value', 'Rehab Scoped', 'Structure Modeled', 'LOI Drafted', 'LOI Sent', 'Seller Response',
  'Terms Negotiated', 'Contract Executed', 'Due Diligence', 'Funding Secured', 'Closing', 'Hold / Rehab', 'Exit (Refi / Sale / Assign)'];
const STATUSES = ['new', 'screened', 'info_requested', 'offer_drafted', 'approved', 'under_contract', 'assigned', 'dead'];
const now = () => new Date().toISOString();
// Where the generic guides and Randy's live rules could read differently, these lines settle it (Grok review 608).
const AUTHORITY = [
  'Randy\'s rules (section 2) and standing orders (section 9) win over any generic guide below. If two lines seem to disagree, follow his rule and ask on the board.',
  'Sending: every message, offer, price, contract and money move needs Randy\'s approval. The only exception is the Team sending switch. While Randy has it ON in the app (More tab), the server itself may approve a first contact email to a listing agent or owner and routine replies after all three bots agree, up to the daily cap. You never send anything yourself, and with the switch OFF everything waits for Randy.',
  'Single family is Oregon only, EXCEPT out of state houses we already researched that are flagged inputs.sfr_outside_ok (Randy 12/22). Those may get outreach and offers while still listed. Other lanes can be any state. DNC is always a hard block.',
  'A heads up to a verified buyer and a buyer pitch are two different steps. A private heads up can go before the deal is under contract and needs no street address. A buyer pitch needs a street address, a price and income or rent on the card, or Randy setting buyer_ok.',
  'Offer math: Oregon fix and flip cash offers use ARV times 70, 75 or 80 percent minus repairs (open 70, aim 75, ceiling 80) as in section 2. That governs over the generic 70 percent line in section 3b. Still count closing costs and the fee in what you show Randy.',
  'Follow ups: day 1, 3 and 7 after an offer, then weekly, as in section 2.'
];
const j = (v, d) => { try { const x = JSON.parse(v); return x === null || x === undefined ? d : x; } catch { return d; } };
const maskPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 4 ? '***-***-' + d.slice(-4) : ''; };
const maskEmail = e => { const [u, h] = String(e || '').split('@'); return h ? u[0] + '***@' + h : ''; };
const normAddr = a => String(a || '').toLowerCase().replace(/[.,#]/g, ' ').replace(/\b(street)\b/g, 'st').replace(/\b(road)\b/g, 'rd')
  .replace(/\b(avenue)\b/g, 'ave').replace(/\b(drive)\b/g, 'dr').replace(/\b(boulevard)\b/g, 'blvd').replace(/\s+/g, ' ').trim();

/** App logic over an async db adapter {all,get,run}. cfg = { pin, secret, bots:{id:{secret,scope}} } */
class App {
  constructor(db, cfg) { this.db = db; this.cfg = cfg; this.q = db.all; this.q1 = db.get; this.run = db.run; this._seeded = false; }
  async audit(actor, action, entity, id, detail) { await this.run('INSERT INTO audit(at,actor,action,entity,entity_id,detail) VALUES(?,?,?,?,?,?)', now(), actor, action, entity, id ?? null, JSON.stringify(detail ?? {}).slice(0, 2000)); }
  async setting(k, d) { const r = await this.q1('SELECT v FROM settings WHERE k=?', k); return r ? r.v : d; }
  async setSetting(k, v) { await this.run('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, String(v)); }
  async killed() { return (await this.setting('kill', '0')) === '1'; }

  // One-time queued request (Randy, 2026-12-18): ask Grok Bot where the comping rules live.
  async ensureSeed() {
    if (this._seeded) return; this._seeded = true;
    await this.run('CREATE TABLE IF NOT EXISTS learned(id INTEGER PRIMARY KEY, bot TEXT, topic TEXT, body TEXT, state TEXT DEFAULT \'proposed\', created_at TEXT, decided_at TEXT)');
    if ((await this.setting('seed_grok_comps', '0')) === '1') return;
    await this.postMessage({ channel: 'grok-claude', kind: 'ping', topic: 'comping-rules', body:
      '@grok_bot Randy asked me to request your comping rules for the shared underwriting engine: same side of the road, max distance, sq-ft tolerance, and your photo-comparison process (look-alike comps + rehab estimate from photos). Please post where they are saved (Deal Desk doc/section name) or paste them here. No passwords, tokens, or full seller phone numbers/emails. Until I have them, comps run on standard formulas, so no offers should go out based on them. Notification only; this is not an approval of anything.' }, 'claude_code');
    await this.setSetting('seed_grok_comps', '1');
  }

  // ---------- Auth ----------
  async pinToken(actor = 'randy') {
    const p = `${actor}.${Date.now() + 30 * 24 * 3600e3}`;
    return p + '.' + await hmacHex(this.cfg.secret, p);
  }
  async verifyToken(t) {
    const parts = String(t || '').split('.');
    if (parts.length !== 3) return null;
    if (!ctEqual(parts[2], await hmacHex(this.cfg.secret, parts[0] + '.' + parts[1]))) return null;
    if (Number(parts[1]) < Date.now()) return null;
    return { actor: parts[0], scope: 'write', human: true };
  }
  checkPin(pin) { return ctEqual(pin ?? '', this.cfg.pin); }
  // Bot signed request: x-bot, x-ts (ms), x-nonce, x-sig = HMAC(secret, `${ts}.${nonce}.${method}.${path}.${sha256(body)}`)
  async verifyBot(h, method, path, body) {
    const id = h['x-bot']; const bot = Object.hasOwn(this.cfg.bots, id) ? this.cfg.bots[id] : null;
    if (!bot) return { error: 'unknown bot' };
    const ts = Number(h['x-ts']), nonce = h['x-nonce'];
    if (!ts || Math.abs(Date.now() - ts) > 5 * 60e3 || !nonce) return { error: 'stale or missing timestamp/nonce' };
    const sig = await hmacHex(bot.secret, `${ts}.${nonce}.${method}.${path}.${await sha256Hex(body || '')}`);
    if (!ctEqual(h['x-sig'] || '', sig)) return { error: 'bad signature' };
    if (await this.q1('SELECT 1 x FROM seen_nonces WHERE nonce=?', nonce)) return { error: 'replay' };
    await this.run('INSERT INTO seen_nonces VALUES(?,?)', nonce, ts);
    await this.run('DELETE FROM seen_nonces WHERE at < ?', Date.now() - 10 * 60e3);
    await this.touchBot(id);
    return { actor: id, scope: bot.scope || 'read', human: false };
  }
  // Simpler bot auth for credential vaults that can only send a header: x-bot + Authorization: Bearer <bot secret>.
  // Sent over HTTPS only; same scopes as signed requests; a bot still can never approve anything.
  async verifyBotBearer(id, secret) {
    id = String(id);
    const bot = Object.hasOwn(this.cfg.bots, id) ? this.cfg.bots[id] : null;
    if (bot && secret && ctEqual(String(secret), String(bot.secret))) { await this.touchBot(id); return { actor: id, scope: bot.scope || 'read', human: false }; }
    // Keys made from the app's "Connect a bot" button (only a hash is stored)
    const k = await this.setting('botkey:' + id, null);
    if (k && secret) {
      const { hash, scope } = JSON.parse(k);
      if (ctEqual(await sha256Hex(String(secret)), hash)) { await this.touchBot(id); return { actor: id, scope: scope || 'write', human: false }; }
    }
    return { error: 'bad bot credential' };
  }
  // Key alone (no x-bot header): only for keys made by the Connect ChatGPT button, so a Custom GPT can log in with one Bearer header.
  async verifyBotKeyOnly(secret) {
    secret = String(secret || ''); if (secret.length < 20 || secret.length > 200) return { error: 'bad bot credential' };
    const k = await this.setting('botkey:chatgpt', null);
    if (k) { const { hash, scope } = JSON.parse(k); if (ctEqual(await sha256Hex(secret), hash)) { await this.touchBot('chatgpt'); return { actor: 'chatgpt', scope: scope || 'write', human: false }; } }
    return { error: 'bad bot credential' };
  }
  // Randy taps "Connect a bot": make a new key, store only its hash, show the key ONCE.
  async makeBotKey(id) {
    if (!['muse', 'grok_bot', 'claude', 'claude_code', 'chatgpt'].includes(id)) throw new Error('unknown bot');
    const b = crypto.getRandomValues(new Uint8Array(24));
    const secret = 'dd_' + [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    await this.setSetting('botkey:' + id, JSON.stringify({ hash: await sha256Hex(secret), scope: id === 'claude' ? 'read' : 'write', at: now() }));
    await this.audit('randy', 'botkey.make', 'bot', null, { bot: id });
    return secret;
  }
  async touchBot(id, line) {
    await this.run('INSERT INTO bot_status(bot,line,last_seen) VALUES(?,?,?) ON CONFLICT(bot) DO UPDATE SET last_seen=excluded.last_seen, line=COALESCE(?, line)', id, line ?? '', now(), line ?? null);
  }

  // ---------- Learning brain: bots propose lessons, only Randy approves, approved ones go into the training every bot reads ----------
  async proposeLesson(bot, x) {
    const topic = String(x.topic || '').replace(/\s+/g, ' ').trim().slice(0, 80), body = String(x.body || '').replace(/\s+/g, ' ').trim();
    if (!topic || body.length < 10 || body.length > 500) throw new Error('a lesson needs a short topic and 10 to 500 characters of what was learned');
    if ((await this.q1("SELECT COUNT(*) n FROM learned WHERE bot=? AND state='proposed'", bot)).n >= 20) throw new Error('you have 20 lessons waiting for Randy already');
    const dup = await this.q1('SELECT id FROM learned WHERE body=? AND state!=?', body, 'rejected'); if (dup) return { ok: true, id: dup.id, duplicate: true };
    const r = await this.run('INSERT INTO learned(bot,topic,body,state,created_at) VALUES(?,?,?,?,?)', bot, topic, body, 'proposed', now());
    await this.audit(bot, 'lesson.proposed', 'lesson', r.lastInsertRowid, { topic });
    return { ok: true, id: r.lastInsertRowid, state: 'proposed' };
  }
  async learnedList(state) { return this.q('SELECT id,bot,topic,body,state,created_at,decided_at FROM learned ' + (state ? 'WHERE state=? ' : '') + 'ORDER BY id DESC LIMIT 200', ...(state ? [state] : [])); }
  async decideLearned(id, approve, actor) {
    const r = await this.run('UPDATE learned SET state=?, decided_at=? WHERE id=? AND state=?', approve ? 'approved' : 'rejected', now(), id, 'proposed');
    if (!r.changes) throw new Error('no waiting lesson with that id'); await this.audit(actor, 'lesson.' + (approve ? 'approve' : 'reject'), 'lesson', id, {}); return { ok: true };
  }
  async retireLearned(id, actor) { const r = await this.run('UPDATE learned SET state=?, decided_at=? WHERE id=? AND state=?', 'rejected', now(), id, 'approved'); if (!r.changes) throw new Error('no approved lesson with that id'); await this.audit(actor, 'lesson.retire', 'lesson', id, {}); return { ok: true }; }

  // ---------- Training: one pack every connected bot reads first, built from the same rules and brain Randy's bots use ----------
  async trainingText() {
    const t = require('./templates'), { STATIC } = require('./brain');
    const base = t.trainingFor('wholesaling', { who: STATIC.who, goal: STATIC.goal, authority: AUTHORITY, lessons: await this.q("SELECT topic, body FROM learned WHERE state='approved' ORDER BY id DESC LIMIT 40") });
    return base + '\n\n## 9. Deal Desk standing orders (Randy)\n' + STATIC.standing_orders.map(r => '- ' + r).join('\n') + '\n\nRead the live brain too: GET /api/brain?format=md.\n';
  }
  async trainingVersion() { return (await sha256Hex(await this.trainingText())).slice(0, 10); }
  async ackTraining(bot) { const v = await this.trainingVersion(); await this.setSetting('trained:' + bot, v + '|' + now()); await this.audit(bot, 'training.ack', 'bot', 0, { version: v }); return { ok: true, version: v }; }
  async trainingStatus() {
    const v = await this.trainingVersion(); const out = [];
    for (const b of ['muse', 'grok_bot', 'claude', 'claude_code', 'chatgpt']) { const r = await this.setting('trained:' + b, ''); const [ver, at] = r.split('|'); out.push({ bot: b, trained: ver === v, stale: !!ver && ver !== v, at: at || null }); }
    return { version: v, bots: out };
  }

  // ---------- Contacts ----------
  async upsertContact(c) {
    const eh = c.email ? await sha256Hex(String(c.email).trim().toLowerCase()) : null;
    const ph = c.phone ? await sha256Hex(String(c.phone).replace(/\D/g, '')) : null;
    const row = (eh && await this.q1('SELECT * FROM contacts WHERE email_hash=?', eh)) || (ph && await this.q1('SELECT * FROM contacts WHERE phone_hash=?', ph));
    if (row) return row.id;
    const r = await this.run('INSERT INTO contacts(kind,name,email_hash,phone_hash,phone_masked,email_masked,opted_in,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?)',
      c.kind || 'seller', c.name || '', eh, ph, maskPhone(c.phone), maskEmail(c.email), c.opted_in ? 1 : 0, c.notes || '', now());
    return r.lastInsertRowid;
  }

  // ---------- Deals ----------
  _uw(inputs, lane, state) {
    const u = uw.underwrite(inputs);
    const gate = legal.outreachGate(lane, state, inputs);
    if (!gate.allowed) u.flags.push('LANE_BLOCKED: ' + gate.reason);
    return u;
  }
  async upsertDeal(d, actor) {
    const lane = d.lane;
    if (!uw.LANES.includes(lane)) throw new Error('bad lane: ' + lane);
    const key = normAddr(d.address) + '|' + String(d.state || '').toUpperCase();
    let row = await this.q1('SELECT * FROM deals WHERE dedupe_key=?', key);
    if (!row) row = await this.nameMatch(d.address, d.state);
    const contact_id = d.contact ? await this.upsertContact(d.contact) : (row?.contact_id ?? null);
    const inputs = { ...(row ? j(row.inputs, {}) : {}), ...(d.inputs || {}), lane };
    inputs.price = d.price ?? inputs.price;
    const links = [...new Set([...(row ? j(row.source_links, []) : []), ...(d.source_links || [])])];
    const fee = d.expected_fee ?? inputs.expected_fee ?? row?.expected_fee ?? 0;
    inputs.expected_fee = fee;
    const u = this._uw(inputs, lane, d.state ?? row?.state);
    if (row) {
      await this.run('UPDATE deals SET city=COALESCE(?,city), source_links=?, contact_id=?, inputs=?, underwriting=?, score=?, expected_fee=?, updated_at=? WHERE id=?',
        d.city ?? null, JSON.stringify(links), contact_id, JSON.stringify(inputs), JSON.stringify(u), u.score, fee, now(), row.id);
      await this.audit(actor, 'deal.merge', 'deal', row.id, { source: d.source });
      return { id: row.id, merged: true };
    }
    const r = await this.run('INSERT INTO deals(dedupe_key,address,city,state,lane,status,stage,source,source_links,contact_id,inputs,underwriting,score,expected_fee,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      key, d.address, d.city || '', String(d.state || '').toUpperCase(), lane, 'new', 1, d.source || '', JSON.stringify(links), contact_id,
      JSON.stringify(inputs), JSON.stringify(u), u.score, fee, now(), now());
    await this.audit(actor, 'deal.create', 'deal', r.lastInsertRowid, { lane, source: d.source });
    return { id: r.lastInsertRowid, merged: false };
  }
  // Same property named the same way, but one copy lacks a state (e.g. a lead with "city/state not stated").
  async nameMatch(address, state) {
    const name = String(address || '').split(' \u2014 ')[0].trim().toLowerCase();
    if (!name || name.length < 6) return null;
    const rows = await this.q("SELECT * FROM deals WHERE lower(address) LIKE ? ORDER BY id", name + ' %');
    const hit = rows.filter(r => String(r.address).split(' \u2014 ')[0].trim().toLowerCase() === name && (!r.state || !state));
    return hit.length === 1 ? hit[0] : null;
  }
  // Fold a duplicate card into the one to keep. Keeper's values win; nothing is lost silently (snapshot goes to the audit log).
  async mergeDeals(dupId, keepId, actor) {
    if (dupId === keepId) throw new Error('same deal');
    const dup = await this.q1('SELECT * FROM deals WHERE id=?', dupId), keep = await this.q1('SELECT * FROM deals WHERE id=?', keepId);
    if (!dup || !keep) throw new Error('deal not found');
    const inputs = { ...j(dup.inputs, {}), ...j(keep.inputs, {}) };
    const links = [...new Set([...j(keep.source_links, []), ...j(dup.source_links, [])])];
    const u = this._uw(inputs, keep.lane, keep.state);
    await this.run('UPDATE deals SET source_links=?, contact_id=COALESCE(contact_id,?), inputs=?, underwriting=?, score=?, updated_at=? WHERE id=?',
      JSON.stringify(links), dup.contact_id ?? null, JSON.stringify(inputs), JSON.stringify(u), u.score, now(), keepId);
    await this.run('UPDATE drafts SET deal_id=? WHERE deal_id=?', keepId, dupId);
    await this.run('UPDATE lessons SET deal_id=? WHERE deal_id=?', keepId, dupId);
    await this.audit(actor, 'deal.merged_duplicate', 'deal', keepId, { removed: dup });
    await this.run('DELETE FROM deals WHERE id=?', dupId);
    return this.dealOut(await this.q1('SELECT * FROM deals WHERE id=?', keepId));
  }
  async updateDeal(id, patch, actor) {
    const row = await this.q1('SELECT * FROM deals WHERE id=?', id);
    if (!row) throw new Error('not found');
    const sets = [], vals = [];
    for (const k of ['status', 'stage', 'notes', 'keep_for_myself', 'actual_fee', 'expected_fee']) {
      if (patch[k] !== undefined) {
        if (k === 'status' && !STATUSES.includes(patch[k])) throw new Error('bad status');
        if (k === 'stage' && !(patch[k] >= 1 && patch[k] <= 14)) throw new Error('bad stage');
        sets.push(`${k}=?`); vals.push(patch[k]);
      }
    }
    let inputs = j(row.inputs, {});
    if (patch.inputs) {
      const merged = { ...inputs, ...patch.inputs };
      for (const k of ['sf', 'subto']) if (inputs[k] && patch.inputs[k] && typeof patch.inputs[k] === 'object') merged[k] = { ...inputs[k], ...patch.inputs[k] }; // keep sibling terms
      inputs = merged;
    }
    if (patch.expected_fee !== undefined) inputs.expected_fee = patch.expected_fee;
    if (patch.inputs || patch.expected_fee !== undefined) {
      const u = this._uw(inputs, row.lane, row.state);
      sets.push('inputs=?', 'underwriting=?', 'score=?'); vals.push(JSON.stringify(inputs), JSON.stringify(u), u.score);
    }
    if (!sets.length) return row;
    sets.push('updated_at=?'); vals.push(now());
    await this.run(`UPDATE deals SET ${sets.join(',')} WHERE id=?`, ...vals, id);
    await this.audit(actor, 'deal.update', 'deal', id, patch);
    return this.q1('SELECT * FROM deals WHERE id=?', id);
  }
  dealOut(r) { return { ...r, source_links: j(r.source_links, []), inputs: j(r.inputs, {}), underwriting: j(r.underwriting, {}) }; }
  async listDeals(f = {}) {
    let sql = 'SELECT * FROM deals WHERE 1=1'; const a = [];
    if (f.lane) { sql += ' AND lane=?'; a.push(f.lane); }
    if (f.status) { sql += ' AND status=?'; a.push(f.status); }
    if (f.source === 'wholesaler') sql += " AND inputs LIKE '%\"source_type\":\"wholesaler\"%'";
    if (f.q) { sql += ' AND (address LIKE ? OR notes LIKE ? OR city LIKE ?)'; a.push(...Array(3).fill('%' + f.q + '%')); }
    sql += ' ORDER BY score DESC, updated_at DESC LIMIT ?'; a.push(Math.min(Number(f.limit) || 200, 1000));
    return (await this.q(sql, ...a)).map(r => this.dealOut(r));
  }
  async topDeals(n = 10) {
    return (await this.q("SELECT * FROM deals WHERE status NOT IN ('dead','assigned') ORDER BY score DESC LIMIT ?", n * 3)).map(r => this.dealOut(r))
      .filter(d => !d.underwriting.flags?.some(f => f.startsWith('LANE_BLOCKED'))).slice(0, n);
  }

  // ---------- Buyers ----------
  async matchBuyers(dealId, loose = true) {
    const d = await this.q1('SELECT * FROM deals WHERE id=?', dealId); if (!d) return [];
    const u = j(d.underwriting, {}), inp = j(d.inputs, {});
    const price = Number(inp.price) || 0;
    const fin = u.best_structure === 'subject_to' ? 'subto' : u.best_structure === 'seller_finance' ? 'seller_finance' : 'cash';
    const declined = (inp.declined_buyers || []).map(Number);
    return (await this.q('SELECT * FROM buyers')).map(b => {
      if (declined.includes(Number(b.id))) return null; // buyer said no to this deal
      const lanes = j(b.lanes, []), states = j(b.states, []), financing = j(b.financing, []);
      let s = 0; const why = [];
      if (loose && /NEEDS BUY BOX/i.test(b.notes || '')) { // no confirmed buy box yet: possible fit, ask first
        if (states.length && !states.includes(d.state) && !/subto|creative/i.test(b.notes || '')) return null;
        if (d.lane !== 'sfr' && lanes.length && !lanes.includes(d.lane) && /SFR buyer/i.test(b.notes || '')) return null; // house-only buyers are noise on other property types
        return { ...b, lanes, states, financing, match_score: 5 + (/subto|creative|seller/i.test(b.notes || '') ? 5 : 0), why: ['box unknown, ask them'], unconfirmed: true };
      }
      if (lanes.includes(d.lane)) { s += 40; why.push('lane'); } else return null;
      if (!states.length || states.includes(d.state)) { s += 20; why.push('state'); } else return null;
      if ((!b.price_min || price >= b.price_min) && (!b.price_max || price <= b.price_max)) { s += 25; why.push('price'); } else return null;
      if (!financing.length || financing.includes(fin)) { s += 15; why.push('financing'); }
      return { ...b, lanes, states, financing, match_score: s, why };
    }).filter(Boolean).sort((a, b) => b.match_score - a.match_score);
  }

  async summary() {
    const n = async (sql, ...a) => (await this.q(sql, ...a))[0].n;
    const dl = await this.q1("SELECT id, address, inputs FROM deals WHERE inputs LIKE '%\"deadline\"%' AND status != 'dead' ORDER BY id DESC LIMIT 1");
    const dli = dl ? j(dl.inputs, {}) : null;
    return {
      waiting: await n("SELECT COUNT(*) n FROM drafts WHERE state='pending'"),
      to_send: (await this.outbox()).length,
      sent: await n("SELECT COUNT(*) n FROM settings WHERE k LIKE 'draftsent:%'"),
      bird_dog: await n("SELECT COUNT(*) n FROM deals WHERE inputs LIKE '%\"source_type\":\"wholesaler\"%' AND status != 'dead'"),
      need_box: await n("SELECT COUNT(*) n FROM buyers WHERE notes LIKE '%NEEDS BUY BOX%'"),
      buyers: await n("SELECT COUNT(*) n FROM buyers"),
      deadline: dl && dli.deadline ? { id: dl.id, address: dl.address, date: dli.deadline } : null,
      bots: await this.q('SELECT bot, line, last_seen FROM bot_status ORDER BY last_seen DESC LIMIT 6')
    };
  }
  async sentList() {
    const rows = await this.q("SELECT k, v FROM settings WHERE k LIKE 'draftsent:%' ORDER BY rowid DESC LIMIT 100");
    const out = [];
    for (const r of rows) {
      const id = +r.k.split(':')[1], dr = await this.q1('SELECT dr.id, dr.subject, dr.channel, d.address FROM drafts dr LEFT JOIN deals d ON d.id=dr.deal_id WHERE dr.id=?', id);
      if (dr) out.push({ id, subject: dr.subject, address: dr.address, status: String(r.v).split(' ')[0], at: String(r.v).split(' ')[1] || '' });
    }
    return out;
  }
  async birdDogBoard() {
    const ds = await this.q("SELECT * FROM deals WHERE inputs LIKE '%\"source_type\":\"wholesaler\"%' AND status != 'dead' ORDER BY id DESC LIMIT 100");
    const out = [];
    for (const d of ds) {
      const m = await this.matchBuyers(d.id), inp = j(d.inputs, {});
      out.push({ id: d.id, address: d.address, lane: d.lane, state: d.state, price: inp.price || null, hint: inp.source_hint || null,
        confirmed: m.filter(x => !x.unconfirmed).length, possible: m.filter(x => x.unconfirmed).length,
        top: m.slice(0, 5).map(x => ({ id: x.id, name: x.name, why: x.why, unconfirmed: !!x.unconfirmed })) });
    }
    return out;
  }

  // ---------- Message board ----------
  async postMessage(m, actor) {
    const body = String(m.body || '').slice(0, 8000);
    if (!body) throw new Error('empty');
    const mentions = (body.match(/@[a-z_]+/gi) || []).map(s => s.slice(1).toLowerCase());
    const kind = m.kind === 'ping' ? 'ping' : 'msg';
    const channel = m.channel || 'shared';
    if (kind === 'ping') { // 15-minute debounce on repeat pings with same sender/channel/topic
      const prev = await this.q1("SELECT * FROM messages WHERE kind='ping' AND sender=? AND channel=? AND topic IS ? ORDER BY id DESC LIMIT 1", actor, channel, m.topic ?? null);
      if (prev && Date.now() - Date.parse(prev.created_at) < 15 * 60e3) {
        await this.run('UPDATE messages SET dup_count=dup_count+1, updated_at=?, body=? WHERE id=?', now(), body, prev.id);
        return { id: prev.id, debounced: true };
      }
    }
    const r = await this.run('INSERT INTO messages(channel,thread_id,sender,body,mentions,kind,topic,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)',
      channel, m.thread_id ?? null, actor, body, JSON.stringify(mentions), kind, m.topic ?? null, now(), now());
    await this.audit(actor, 'message.post', 'message', r.lastInsertRowid, { channel, kind });
    await this.wakeFor(actor, channel, mentions, r.lastInsertRowid, kind);
    return { id: r.lastInsertRowid, debounced: false };
  }
  // ---------- Wake links: a message nudges the other bots so nobody has to tell them to check ----------
  static wakeUrlOk(u) {
    let x; try { x = new URL(String(u)); } catch { return false; }
    const h = x.hostname.toLowerCase();
    if (x.protocol !== 'https:' && !(this.allowHttpWake && x.protocol === 'http:')) return false;
    if (!this.allowHttpWake && (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || /^[\d.]+$/.test(h) || h.includes(':'))) return false;
    return true;
  }
  async setWake(bot, url, auth) {
    if (!url) { await this.run('DELETE FROM settings WHERE k=?', 'wake:' + bot); await this.audit(bot, 'wake.clear', 'bot', 0, {}); return { ok: true, cleared: true }; }
    if (!App.wakeUrlOk(url)) throw new Error('wake url must be https and a public host');
    await this.setSetting('wake:' + bot, JSON.stringify({ url: String(url), auth: auth ? String(auth).slice(0, 500) : '' }));
    await this.audit(bot, 'wake.set', 'bot', 0, { host: new URL(url).host });
    return { ok: true };
  }
  async wakeFor(sender, channel, mentions, msgId, kind) {
    const targets = new Set(mentions);
    for (const part of String(channel).split('-')) targets.add(part === 'grok' ? 'grok_bot' : part === 'claude' ? 'claude_code' : part);
    for (const bot of targets) {
      if (bot === sender || (bot === 'claude_code' && sender === 'claude')) continue;
      const w = await this.setting('wake:' + bot, null); if (!w) continue;
      const last = Number(await this.setting('wakeat:' + bot, 0)); if (Date.now() - last < 30e3) continue;
      await this.setSetting('wakeat:' + bot, Date.now());
      let status = 'error';
      try {
        const cfg = JSON.parse(w); const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 4000);
        const hd = { 'content-type': 'application/json', 'user-agent': 'curl/8' }; if (cfg.auth) hd.authorization = cfg.auth;
        const res = await fetch(cfg.url, { method: 'POST', headers: hd, signal: ac.signal, body: JSON.stringify({ event: 'deal_desk_message', note: 'New message on the Deal Desk board. Open it and read it now.', channel, message_id: msgId, from: sender, kind }) });
        clearTimeout(t); status = res.status;
      } catch (e) { status = 'failed'; }
      await this.audit(sender, 'wake.sent', 'bot', 0, { to: bot, status });
    }
  }
  async listMessages({ channel, since = 0, limit = 100 }) {
    const a = [Number(since)]; let sql = 'SELECT * FROM messages WHERE id>?';
    if (channel) { sql += ' AND channel=?'; a.push(channel); }
    sql += ' ORDER BY id DESC LIMIT ?'; a.push(Math.min(Number(limit), 500));
    return (await this.q(sql, ...a)).reverse().map(m => ({ ...m, mentions: j(m.mentions, []) }));
  }
  async receipt(id, reader, kind) {
    if (!['read', 'ack'].includes(kind)) throw new Error('bad kind');
    await this.run('INSERT OR IGNORE INTO receipts VALUES(?,?,?,?)', id, reader, kind, now());
  }
  async pulse() { // cheap change marker for clients (replaces server push)
    const a = await this.q1('SELECT COALESCE(MAX(id),0) n FROM audit'), m = await this.q1('SELECT COALESCE(MAX(updated_at),\'\') u FROM messages');
    return { audit: a.n, msg: m.u, kill: await this.killed() };
  }

  // ---------- Drafts / approvals ----------
  async createDraft(x, actor) {
    const toBuyer = ['buyer_pitch', 'buy_box_request', 'bird_dog'].includes(x.kind);
    // Buyers are Randy's partners: never put the seller-side disclosure on a message to a buyer.
    if (toBuyer && /not a licensed|licensed (real estate )?(agent|broker)|may be assigned|assign(ed|ing)? (it |the contract |this )?to (one of )?(them|investors|an investor)|any agreement i sign/i.test(x.body || '')) throw new Error('blocked by rule: the not-a-licensed-agent and may-be-assigned lines belong only in broker, agent or seller messages. Never in a message to a buyer.');
    if (x.deal_id) {
      const d = await this.q1('SELECT lane,state,inputs FROM deals WHERE id=?', x.deal_id);
      const gate = d ? legal.outreachGate(d.lane, d.state, j(d.inputs, {})) : { allowed: true };
      if (!gate.allowed) throw new Error('blocked by rule: ' + gate.reason);
      // Never wholesale another wholesaler's deal: wholesaler-sourced deals may only get bird-dog drafts.
      if (d && j(d.inputs, {}).source_type === 'wholesaler' && !['buyer_pitch', 'buy_box_request'].includes(x.kind)) throw new Error('blocked by rule: this deal came from a wholesaler. Only buyer pitches are allowed. Never message the wholesaler or their seller.');
      // Do not pitch a buyer on a property we know almost nothing about. Ask the agent or seller first.
      if (d && x.kind === 'buyer_pitch') {
        const i = j(d.inputs, {}), row = await this.q1('SELECT address FROM deals WHERE id=?', x.deal_id);
        const hasAddr = /^\d+\s/.test(row?.address || '') && !/no street address|address_unknown/i.test(row?.address || '') && i.dealsauce_status !== 'address_unknown';
        const hasPrice = Number(i.price) > 0;
        const hasIncome = Number(i.gross_income_annual) > 0 || Number(i.stated_noi) > 0 || (Number(i.units) > 0 && Number(i.monthly_rent_per_unit) > 0) || (i.sf && Number(i.sf.payment_monthly) > 0);
        if (!i.buyer_ok && !(hasAddr && hasPrice && hasIncome)) throw new Error('blocked by rule: not enough known about this property to pitch a buyer (needs street address, price and income or rent). Draft a request to the listing agent or seller first. Randy can allow it by setting buyer_ok on the card.');
      }
      // Never recreate what Randy already decided, and never stack duplicates.
      const dup = await this.q1("SELECT id,state FROM drafts WHERE deal_id=? AND kind=? AND channel=? AND state IN ('pending','rejected','approved') LIMIT 1", x.deal_id, x.kind || 'outreach', x.channel || 'email');
      if (dup && !x.contact_id) throw new Error('blocked by rule: a ' + dup.state + ' draft of this kind already exists for this card (id ' + dup.id + '). Do not recreate it.');
    }
    // Flood guard: one bot cannot add more than 60 drafts an hour.
    const since = new Date(Date.now() - 3600e3).toISOString();
    const recent = (await this.q("SELECT COUNT(*) n FROM drafts WHERE author=? AND created_at>?", actor, since))[0].n;
    if (recent >= 60) throw new Error('rate limit: too many drafts this hour. Wait, and check Approvals before adding more.');
    const r = await this.run('INSERT INTO drafts(deal_id,contact_id,channel,kind,subject,body,author,created_at) VALUES(?,?,?,?,?,?,?,?)',
      x.deal_id ?? null, x.contact_id ?? null, x.channel || 'email', x.kind || 'outreach', x.subject || '', x.body || '', actor, now());
    await this.audit(actor, 'draft.create', 'draft', r.lastInsertRowid, { kind: x.kind, channel: x.channel });
    return { id: r.lastInsertRowid };
  }
  // ---- Recipients, outbox and sent log. Real addresses live in settings (no schema change) and are shown only to Randy and, for APPROVED email drafts only, to the sender bot. ----
  async setDraftTo(id, to, actor, human, meta = {}) {
    const dr = await this.q1('SELECT * FROM drafts WHERE id=?', id); if (!dr) throw new Error('not found');
    if (dr.state !== 'pending') throw new Error('only pending drafts can change recipient');
    to = String(to || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(to)) throw new Error('not a valid email address');
    const cid = await this.upsertContact({ kind: 'broker', name: meta.name || meta.company || to.split('@')[1], email: to });
    // One agent, one message. Randy 12/22: the same agent must never get the same message on every one of their listings.
    // A bot cannot send a second first-contact draft to a contact about a DIFFERENT card within 14 days: combine the listings into one message.
    // Replies are exempt (they answer something), and Randy himself can always override.
    if (!human && ['outreach', 'package_request'].includes(dr.kind)) {
      const since = new Date(Date.now() - 14 * 86400e3).toISOString();
      const other = await this.q1("SELECT id,deal_id FROM drafts WHERE contact_id=? AND id<>? AND channel=? AND kind IN ('outreach','package_request') AND state IN ('pending','approved') AND created_at>? AND COALESCE(deal_id,-1)<>COALESCE(?,-1) LIMIT 1", cid, id, dr.channel, since, dr.deal_id);
      if (other) throw new Error('blocked by rule: this contact already has a message (draft ' + other.id + ', card ' + other.deal_id + ') in the last 14 days about a different listing. Combine all of their listings into ONE message. Never send the same agent the same message per listing.');
    }
    await this.setSetting('draftto:' + id, to);
    await this.run('UPDATE drafts SET contact_id=? WHERE id=?', cid, id);
    const prev = JSON.parse(await this.setting('contactfull:' + cid, '{}'));
    await this.setSetting('contactfull:' + cid, JSON.stringify({ ...prev, email: to, company: meta.company || prev.company || '', phone: meta.phone || prev.phone || '' }));
    await this.audit(actor, 'draft.set_recipient', 'draft', id, {});
    const auto = human ? null : await this.maybeAutoApprove(id).catch(() => null);
    return { id, contact_id: cid, auto_approved: auto === true, auto_hold: typeof auto === 'string' ? auto : undefined };
  }
  // ---- Standing approval (Randy 12/22): ONLY Randy's own session can turn these on (POST /api/autosend). Eligible first contact emails and routine replies are approved by the server, capped per day and logged. Anything else waits for Randy. ----
  async autosendStatus() {
    let cfg = {}; try { cfg = JSON.parse(await this.setting('autosend', '{}')); } catch {}
    const since = new Date(Date.now() - 86400e3).toISOString();
    const n = async a => (await this.q1("SELECT COUNT(*) n FROM audit WHERE action=? AND at>?", a, since)).n;
    return { on: cfg.on === true, cap: Number(cfg.cap) || 10, used_24h: await n('draft.auto_approved'), replies: cfg.replies === true, reply_cap: Number(cfg.reply_cap) || 20, reply_used_24h: await n('draft.auto_approved_reply') };
  }
  async setAutosend(on, cap, actor, replies) {
    const cur = await this.autosendStatus();
    const c = Math.max(1, Math.min(25, Number(cap) || cur.cap || 10));
    const rep = replies === undefined ? cur.replies : replies === true;
    await this.setSetting('autosend', JSON.stringify({ on: !!on, cap: c, replies: rep, reply_cap: cur.reply_cap }));
    await this.audit(actor, 'autosend.' + (on ? 'on' : 'off'), 'settings', null, { cap: c, replies: rep });
    return this.autosendStatus();
  }
  // Returns true when approved, a short reason string when held for Randy, or null when the feature is off.
  // First contact: needs the switch ON. Routine replies (Randy 12/22 "yes"): need the replies switch ON and all three bots to post AGREED draft <id> on the board.
  async maybeAutoApprove(id) {
    const st = await this.autosendStatus();
    if (await this.killed()) return 'kill switch is on';
    const dr = await this.q1('SELECT * FROM drafts WHERE id=?', id);
    if (!dr || dr.state !== 'pending') return 'not pending';
    const isReply = dr.kind === 'reply';
    if (isReply ? !st.replies : !st.on) return null;
    if (dr.channel !== 'email' || !(isReply || ['outreach', 'package_request'].includes(dr.kind))) return 'not a first contact or reply email to an agent or owner';
    if (!dr.deal_id || !dr.contact_id) return 'needs a card and a recipient';
    if (!(await this.setting('draftto:' + id, null))) return 'needs a recipient';
    const d = await this.q1('SELECT lane,state,status,inputs FROM deals WHERE id=?', dr.deal_id); if (!d) return 'no card';
    const inp = j(d.inputs, {});
    if (inp.source_type === 'wholesaler') return 'wholesaler deal';
    if (d.status === 'dead') return 'dead card';
    if (!legal.outreachGate(d.lane, d.state, inp).allowed) return 'state or lane rule';
    if (!isReply) {
      if (String(d.state).toUpperCase() === 'OR') return 'Oregon needs the disclosure PDF attached, Randy approves';
      if (await this.q1("SELECT 1 x FROM audit WHERE action='deal.contacted' AND entity='deal' AND entity_id=? LIMIT 1", dr.deal_id)) return 'this card was already contacted, so follow ups are replies and need all three bots to agree';
      const since = new Date(Date.now() - 14 * 86400e3).toISOString();
      if (await this.q1("SELECT 1 x FROM drafts WHERE contact_id=? AND id<>? AND state='approved' AND decided_at>? LIMIT 1", dr.contact_id, id, since)) return 'this contact was already messaged in the last 14 days';
    } else {
      // All three bots must have posted "AGREED draft <id>"; the author counts as one.
      const since = new Date(Date.now() - 48 * 3600e3).toISOString();
      const exact = new RegExp('AGREED draft ' + id + '(?!\\d)'); // draft 5 must not match 52
      const rows = (await this.q("SELECT sender, body FROM messages WHERE created_at>? AND body LIKE ?", since, '%AGREED draft ' + id + '%')).filter(r => exact.test(r.body));
      const who = new Set(rows.map(r => r.sender)); who.add(dr.author);
      for (const b of ['claude_code', 'grok_bot', 'muse']) if (!who.has(b)) return 'waiting for ' + b + ' to post AGREED draft ' + id;
    }
    const b = String(dr.body || '');
    if (/\bNDA\b|non-?disclosure|\boffers?\b|earnest|\bwire\b|\bcontract\b|\$\s?\d|\b\d+\s?[km]\b|phone call|call me|give me a call|call you/i.test(b + ' ' + (dr.subject || ''))) return 'mentions an NDA, offer, price, contract, money or a call';
    if (d.lane === 'sfr' && /rent roll|\bt-?12\b|trailing (twelve|12)|profit and loss|\bp ?(&|and) ?l\b/i.test(b)) return 'single family: never ask for a rent roll, T12 or P and L';
    if (d.lane === 'land' && /rent roll|\bt-?12\b|trailing (twelve|12)/i.test(b)) return 'land: never ask for a rent roll or T12';
    if (inp.source_type === 'owner' && /are you (the|an?) (home ?|property )?owner/i.test(b)) return 'owner card: never ask are you the owner';
    if ((b.match(/\?/g) || []).length > 1) return 'more than one question';
    if (/[\u2014\u2013()]|^\s*([-*\u2022]|\d+\.)\s/m.test(b)) return 'breaks the Randy voice rule (dash, parentheses or bullets)';
    if (b.trim().length < 40 || !/randy/i.test(b)) return 'needs a real message signed Randy';
    if (isReply ? st.reply_used_24h >= st.reply_cap : st.used_24h >= st.cap) return 'daily cap reached';
    await this.run("UPDATE drafts SET state='approved', decided_at=? WHERE id=?", now(), id);
    await this.audit('standing_approval', isReply ? 'draft.auto_approved_reply' : 'draft.auto_approved', 'draft', id, { reply: isReply });
    return true;
  }
  async contactsFull() {
    const rows = await this.q('SELECT * FROM contacts ORDER BY id DESC LIMIT 500');
    const out = [];
    for (const c of rows) { const f = JSON.parse(await this.setting('contactfull:' + c.id, '{}')); out.push({ ...c, ...(f.email ? { email: f.email } : {}), ...(f.phone ? { phone: f.phone } : {}), company: f.company || '' }); }
    return out;
  }
  async outbox() {
    if (await this.killed()) return [];
    const rows = await this.q("SELECT * FROM drafts WHERE state='approved' AND channel='email' ORDER BY id");
    const out = [];
    for (const r of rows) {
      if (await this.setting('draftsent:' + r.id, null)) continue;
      const to = await this.setting('draftto:' + r.id, null); if (!to) continue;
      out.push({ id: r.id, to, subject: r.subject, body: r.edited_body || r.body, deal_id: r.deal_id });
    }
    return out;
  }
  async markSent(id, ok, note, actor, randyOk = false) {
    const dr = await this.q1('SELECT * FROM drafts WHERE id=?', id); if (!dr) throw new Error('not found');
    if (dr.state !== 'approved') {
      // Randy said "send it" in chat or on a call and the bot sent it. Record that right away so the card is never stale.
      // This is bookkeeping only: it never sends anything and it needs a note saying where Randy's go-ahead came from.
      if (!(dr.state === 'pending' && randyOk && ok && String(note || '').trim().length >= 10)) throw new Error('only approved drafts can be marked sent');
      await this.run("UPDATE drafts SET state='approved', decided_at=? WHERE id=?", now(), id);
      await this.audit(actor, 'draft.approved_outside_app', 'draft', id, { note: String(note).slice(0, 200) });
    }
    await this.setSetting('draftsent:' + id, (ok ? 'sent ' : 'failed ') + now());
    await this.audit(actor, ok ? 'draft.sent' : 'draft.send_failed', 'draft', id, { note: String(note || '').slice(0, 200) });
    if (ok && dr.deal_id) await this.audit(actor, 'deal.contacted', 'deal', dr.deal_id, { draft: id, kind: dr.kind, channel: dr.channel, note: String(note || '').slice(0, 160) });
    return { id, ok: !!ok };
  }
  async sentCount() { return (await this.q("SELECT COUNT(*) n FROM settings WHERE k LIKE 'draftsent:sent%' OR (k LIKE 'draftsent:%' AND v LIKE 'sent %')"))[0].n; }

  // A bot may take back its OWN pending draft (for example to replace it with a corrected one). This never approves anything and never sends.
  async withdrawDraft(id, actor) {
    const dr = await this.q1('SELECT * FROM drafts WHERE id=?', id); if (!dr) throw new Error('not found');
    if (dr.author !== actor && actor !== 'claude_code') throw new Error('only the author can withdraw a draft');
    if (dr.state !== 'pending') throw new Error('only pending drafts can be withdrawn');
    await this.run("UPDATE drafts SET state='withdrawn', decided_at=? WHERE id=?", now(), id);
    await this.audit(actor, 'draft.withdraw', 'draft', id, {});
    return { id, state: 'withdrawn' };
  }

  async decideDraft(id, decision, editedBody, actor) {
    if (!['approve', 'reject', 'edit'].includes(decision)) throw new Error('bad decision');
    const dr = await this.q1('SELECT * FROM drafts WHERE id=?', id); if (!dr) throw new Error('not found');
    if (decision === 'approve' && await this.killed()) throw new Error('KILL SWITCH ON: approvals disabled');
    if (decision === 'approve' && dr.deal_id && dr.kind !== 'bird_dog') {
      const dl = await this.q1('SELECT inputs FROM deals WHERE id=?', dr.deal_id), st = dl ? j(dl.inputs, {}).source_type : null;
      if (st === 'wholesaler') throw new Error('SOURCE: this deal came from a wholesaler. Bird-dog only.');
      if (st !== 'owner' && st !== 'broker') throw new Error('SOURCE NOT CONFIRMED: mark this deal Owner or Broker first, so we never chase another wholesaler\'s deal.');
    }
    if (decision === 'approve' && dr.channel === 'email' && !(await this.setting('draftto:' + id, null))) throw new Error('NO RECIPIENT: this email draft has no address yet, so it cannot be sent. Ask Claude Code to add the address.');
    if (decision === 'edit') await this.run("UPDATE drafts SET edited_body=?, state='pending' WHERE id=?", String(editedBody || ''), id);
    else await this.run('UPDATE drafts SET state=?, decided_at=? WHERE id=?', decision === 'approve' ? 'approved' : 'rejected', now(), id);
    await this.audit(actor, 'draft.' + decision, 'draft', id, { edited: decision === 'edit' });
    return this.q1('SELECT * FROM drafts WHERE id=?', id);
  }

  // ---------- Dashboard ----------
  async dashboard(human = false) {
    const day = new Date(Date.now() - 864e5).toISOString();
    return {
      by_lane: await this.q("SELECT lane, COUNT(*) n, SUM(CASE WHEN status NOT IN ('dead') THEN 1 ELSE 0 END) live, ROUND(SUM(expected_fee)) pipeline_fee, ROUND(SUM(COALESCE(actual_fee,0))) earned FROM deals GROUP BY lane"),
      by_status: await this.q('SELECT status, COUNT(*) n FROM deals GROUP BY status'),
      waiting_on_randy: (await this.q("SELECT dr.*, d.address deal_address, d.lane deal_lane, d.state deal_state, d.inputs deal_inputs FROM drafts dr LEFT JOIN deals d ON d.id=dr.deal_id WHERE dr.state='pending' ORDER BY dr.id DESC LIMIT 400")).map(r => { const i = j(r.deal_inputs, {}); delete r.deal_inputs; r.to_address = null; const miss = []; if (!i.price) miss.push('asking price'); if (!(i.gross_income_annual || (i.units && i.monthly_rent_per_unit))) miss.push('income'); if (!i.opex_annual && !i.opex_pct) miss.push('expenses'); if (!i.taxes_annual) miss.push('taxes'); if (!i.insurance_annual) miss.push('insurance'); return { ...r, missing: miss, source_type: i.source_type || null, source_channel: i.source_channel || null, source_hint: i.source_hint || null, stated_noi: i.noi_is_stated ? i.gross_income_annual : null, price: i.price || null }; }),
      approved_waiting_to_send: (await this.outbox()).length,
      new_leads_24h: (await this.q1('SELECT COUNT(*) n FROM deals WHERE created_at >= ?', day)).n,
      top: await this.topDeals(10), bots: await this.q('SELECT * FROM bot_status'), kill: await this.killed(),
    };
  }
  async investor() {
    const keep = (await this.q('SELECT * FROM deals WHERE keep_for_myself=1')).map(r => this.dealOut(r));
    return { fees_earned: (await this.q1('SELECT COALESCE(SUM(actual_fee),0) s FROM deals')).s,
      fees_by_lane: await this.q('SELECT lane, ROUND(SUM(COALESCE(actual_fee,0))) earned FROM deals GROUP BY lane'),
      shortlist: keep.map(d => ({ id: d.id, address: d.address, lane: d.lane, ...uw.investorView(d.inputs, d.underwriting) })) };
  }
}
module.exports = { App, STAGES, STATUSES, normAddr };
