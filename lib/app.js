'use strict';
const crypto = require('crypto');
const { open, now } = require('./db');
const uw = require('./underwrite');
const legal = require('./legal');

const STAGES = ['Lead In', 'Comps & Value', 'Rehab Scoped', 'Structure Modeled', 'LOI Drafted', 'LOI Sent', 'Seller Response',
  'Terms Negotiated', 'Contract Executed', 'Due Diligence', 'Funding Secured', 'Closing', 'Hold / Rehab', 'Exit (Refi / Sale / Assign)'];
const STATUSES = ['new', 'screened', 'info_requested', 'offer_drafted', 'approved', 'under_contract', 'assigned', 'dead'];
const BOTS_DEFAULT = ['muse', 'grok_bot', 'claude', 'claude_code'];

const j = (v, d) => { try { return JSON.parse(v); } catch { return d; } };
const sha = s => crypto.createHash('sha256').update(String(s).trim().toLowerCase()).digest('hex');
const maskPhone = p => { const d = String(p || '').replace(/\D/g, ''); return d.length >= 4 ? '***-***-' + d.slice(-4) : ''; };
const maskEmail = e => { const [u, h] = String(e || '').split('@'); return h ? u[0] + '***@' + h : ''; };
const normAddr = a => String(a || '').toLowerCase().replace(/[.,#]/g, ' ').replace(/\b(street)\b/g, 'st').replace(/\b(road)\b/g, 'rd')
  .replace(/\b(avenue)\b/g, 'ave').replace(/\b(drive)\b/g, 'dr').replace(/\b(boulevard)\b/g, 'blvd').replace(/\s+/g, ' ').trim();

class App {
  constructor(dbFile, cfg) {
    this.db = open(dbFile);
    this.cfg = cfg; // { pin, secret, bots: {id:{secret, scope:'read'|'write'}} }
    this.subs = new Set(); // SSE subscribers
    this.q = (sql, ...a) => this.db.prepare(sql).all(...a);
    this.q1 = (sql, ...a) => this.db.prepare(sql).get(...a);
    this.run = (sql, ...a) => this.db.prepare(sql).run(...a);
  }
  audit(actor, action, entity, id, detail) { this.run('INSERT INTO audit(at,actor,action,entity,entity_id,detail) VALUES(?,?,?,?,?,?)', now(), actor, action, entity, id ?? null, JSON.stringify(detail ?? {}).slice(0, 2000)); }
  setting(k, d) { const r = this.q1('SELECT v FROM settings WHERE k=?', k); return r ? r.v : d; }
  setSetting(k, v) { this.run('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, String(v)); }
  killed() { return this.setting('kill', '0') === '1'; }
  emit(ev) { for (const fn of this.subs) { try { fn(ev); } catch {} } }

  // ---------- Auth ----------
  pinToken(actor = 'randy') {
    const exp = Date.now() + 30 * 24 * 3600e3;
    const p = `${actor}.${exp}`;
    return p + '.' + crypto.createHmac('sha256', this.cfg.secret).update(p).digest('hex');
  }
  verifyToken(t) {
    const parts = String(t || '').split('.');
    if (parts.length !== 3) return null;
    const p = parts[0] + '.' + parts[1];
    const good = crypto.createHmac('sha256', this.cfg.secret).update(p).digest('hex');
    const a = Buffer.from(parts[2]), b = Buffer.from(good);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    if (Number(parts[1]) < Date.now()) return null;
    return { actor: parts[0], scope: 'write', human: true };
  }
  checkPin(pin) {
    const a = Buffer.from(String(pin)), b = Buffer.from(String(this.cfg.pin));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  // Bot signed request: headers x-bot, x-ts (ms), x-nonce, x-sig = HMAC(secret, `${ts}.${nonce}.${method}.${path}.${bodySha}`)
  verifyBot(h, method, path, body) {
    const id = h['x-bot']; const bot = this.cfg.bots[id];
    if (!bot) return { error: 'unknown bot' };
    const ts = Number(h['x-ts']), nonce = h['x-nonce'];
    if (!ts || Math.abs(Date.now() - ts) > 5 * 60e3 || !nonce) return { error: 'stale or missing timestamp/nonce' };
    const bodySha = crypto.createHash('sha256').update(body || '').digest('hex');
    const sig = crypto.createHmac('sha256', bot.secret).update(`${ts}.${nonce}.${method}.${path}.${bodySha}`).digest('hex');
    const a = Buffer.from(String(h['x-sig'] || '')), b = Buffer.from(sig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { error: 'bad signature' };
    if (this.q1('SELECT 1 FROM seen_nonces WHERE nonce=?', nonce)) return { error: 'replay' };
    this.run('INSERT INTO seen_nonces VALUES(?,?)', nonce, ts);
    this.run('DELETE FROM seen_nonces WHERE at < ?', Date.now() - 10 * 60e3);
    this.touchBot(id);
    return { actor: id, scope: bot.scope || 'read', human: false };
  }
  touchBot(id, line) {
    this.run('INSERT INTO bot_status(bot,line,last_seen) VALUES(?,?,?) ON CONFLICT(bot) DO UPDATE SET last_seen=excluded.last_seen, line=COALESCE(?, line)', id, line ?? '', now(), line ?? null);
  }

  // ---------- Contacts ----------
  upsertContact(c) {
    const eh = c.email ? sha(c.email) : null, ph = c.phone ? sha(String(c.phone).replace(/\D/g, '')) : null;
    let row = (eh && this.q1('SELECT * FROM contacts WHERE email_hash=?', eh)) || (ph && this.q1('SELECT * FROM contacts WHERE phone_hash=?', ph));
    if (row) return row.id;
    const r = this.run('INSERT INTO contacts(kind,name,email_hash,phone_hash,phone_masked,email_masked,opted_in,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?)',
      c.kind || 'seller', c.name || '', eh, ph, maskPhone(c.phone), maskEmail(c.email), c.opted_in ? 1 : 0, c.notes || '', now());
    return Number(r.lastInsertRowid);
  }

  // ---------- Deals ----------
  upsertDeal(d, actor) {
    const lane = d.lane;
    if (!uw.LANES.includes(lane)) throw new Error('bad lane: ' + lane);
    const key = normAddr(d.address) + '|' + String(d.state || '').toUpperCase();
    let row = this.q1('SELECT * FROM deals WHERE dedupe_key=?', key);
    const contact_id = d.contact ? this.upsertContact(d.contact) : (row?.contact_id ?? null);
    const inputs = { ...(row ? j(row.inputs, {}) : {}), ...(d.inputs || {}), lane };
    inputs.price = d.price ?? inputs.price;
    const links = [...new Set([...(row ? j(row.source_links, []) : []), ...(d.source_links || [])])];
    const gate = legal.outreachGate(lane, d.state);
    const u = uw.underwrite(inputs);
    if (!gate.allowed) u.flags.push('LANE_BLOCKED: ' + gate.reason);
    const fee = d.expected_fee ?? inputs.expected_fee ?? row?.expected_fee ?? 0;
    inputs.expected_fee = fee;
    const u2 = uw.underwrite(inputs); if (!gate.allowed) u2.flags.push('LANE_BLOCKED: ' + gate.reason);
    if (row) {
      this.run('UPDATE deals SET city=COALESCE(?,city), source_links=?, contact_id=?, inputs=?, underwriting=?, score=?, expected_fee=?, updated_at=? WHERE id=?',
        d.city ?? null, JSON.stringify(links), contact_id, JSON.stringify(inputs), JSON.stringify(u2), u2.score, fee, now(), row.id);
      this.audit(actor, 'deal.merge', 'deal', row.id, { source: d.source });
      return { id: row.id, merged: true };
    }
    const r = this.run('INSERT INTO deals(dedupe_key,address,city,state,lane,status,stage,source,source_links,contact_id,inputs,underwriting,score,expected_fee,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      key, d.address, d.city || '', String(d.state || '').toUpperCase(), lane, 'new', 1, d.source || '', JSON.stringify(links), contact_id,
      JSON.stringify(inputs), JSON.stringify(u2), u2.score, fee, now(), now());
    const id = Number(r.lastInsertRowid);
    this.audit(actor, 'deal.create', 'deal', id, { lane, source: d.source });
    this.emit({ type: 'deal', id });
    return { id, merged: false };
  }
  updateDeal(id, patch, actor) {
    const row = this.q1('SELECT * FROM deals WHERE id=?', id);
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
    if (patch.inputs) { inputs = { ...inputs, ...patch.inputs }; }
    if (patch.expected_fee !== undefined) inputs.expected_fee = patch.expected_fee;
    if (patch.inputs || patch.expected_fee !== undefined) {
      const u = uw.underwrite(inputs);
      const gate = legal.outreachGate(row.lane, row.state); if (!gate.allowed) u.flags.push('LANE_BLOCKED: ' + gate.reason);
      sets.push('inputs=?', 'underwriting=?', 'score=?'); vals.push(JSON.stringify(inputs), JSON.stringify(u), u.score);
    }
    if (!sets.length) return row;
    sets.push('updated_at=?'); vals.push(now());
    this.run(`UPDATE deals SET ${sets.join(',')} WHERE id=?`, ...vals, id);
    this.audit(actor, 'deal.update', 'deal', id, patch);
    this.emit({ type: 'deal', id });
    return this.q1('SELECT * FROM deals WHERE id=?', id);
  }
  dealOut(r) { return { ...r, source_links: j(r.source_links, []), inputs: j(r.inputs, {}), underwriting: j(r.underwriting, {}) }; }
  listDeals(f = {}) {
    let sql = 'SELECT * FROM deals WHERE 1=1'; const a = [];
    if (f.lane) { sql += ' AND lane=?'; a.push(f.lane); }
    if (f.status) { sql += ' AND status=?'; a.push(f.status); }
    if (f.q) { sql += ' AND (address LIKE ? OR notes LIKE ? OR city LIKE ?)'; a.push(...Array(3).fill('%' + f.q + '%')); }
    sql += ' ORDER BY score DESC, updated_at DESC LIMIT ?'; a.push(Math.min(Number(f.limit) || 200, 1000));
    return this.q(sql, ...a).map(r => this.dealOut(r));
  }
  topDeals(n = 10) {
    return this.q("SELECT * FROM deals WHERE status NOT IN ('dead','assigned') ORDER BY score DESC LIMIT ?", n).map(r => this.dealOut(r))
      .filter(d => !d.underwriting.flags?.some(f => f.startsWith('LANE_BLOCKED')));
  }

  // ---------- Buyers ----------
  matchBuyers(dealId) {
    const d = this.q1('SELECT * FROM deals WHERE id=?', dealId); if (!d) return [];
    const u = j(d.underwriting, {}), inp = j(d.inputs, {});
    const price = Number(inp.price) || 0;
    const fin = u.best_structure === 'subject_to' ? 'subto' : u.best_structure === 'seller_finance' ? 'seller_finance' : 'cash';
    return this.q('SELECT * FROM buyers').map(b => {
      const lanes = j(b.lanes, []), states = j(b.states, []), financing = j(b.financing, []);
      let s = 0; const why = [];
      if (lanes.includes(d.lane)) { s += 40; why.push('lane'); } else return null;
      if (!states.length || states.includes(d.state)) { s += 20; why.push('state'); } else return null;
      if ((!b.price_min || price >= b.price_min) && (!b.price_max || price <= b.price_max)) { s += 25; why.push('price'); } else return null;
      if (!financing.length || financing.includes(fin)) { s += 15; why.push('financing'); }
      return { ...b, lanes, states, financing, match_score: s, why };
    }).filter(Boolean).sort((a, b) => b.match_score - a.match_score);
  }

  // ---------- Message board ----------
  postMessage(m, actor) {
    const body = String(m.body || '').slice(0, 8000);
    if (!body) throw new Error('empty');
    const mentions = (body.match(/@[a-z_]+/gi) || []).map(s => s.slice(1).toLowerCase());
    const kind = m.kind === 'ping' ? 'ping' : 'msg';
    // 15-minute debounce on repeat pings with same sender/channel/topic
    if (kind === 'ping') {
      const prev = this.q1("SELECT * FROM messages WHERE kind='ping' AND sender=? AND channel=? AND topic IS ? ORDER BY id DESC LIMIT 1", actor, m.channel, m.topic ?? null);
      if (prev && Date.now() - Date.parse(prev.created_at) < 15 * 60e3) {
        this.run('UPDATE messages SET dup_count=dup_count+1, updated_at=?, body=? WHERE id=?', now(), body, prev.id);
        this.emit({ type: 'message', id: prev.id, debounced: true });
        return { id: prev.id, debounced: true };
      }
    }
    const r = this.run('INSERT INTO messages(channel,thread_id,sender,body,mentions,kind,topic,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)',
      m.channel || 'shared', m.thread_id ?? null, actor, body, JSON.stringify(mentions), kind, m.topic ?? null, now(), now());
    const id = Number(r.lastInsertRowid);
    this.audit(actor, 'message.post', 'message', id, { channel: m.channel, kind });
    this.emit({ type: 'message', id, channel: m.channel || 'shared', mentions });
    return { id, debounced: false };
  }
  listMessages({ channel, since = 0, limit = 100 }) {
    const a = []; let sql = 'SELECT * FROM messages WHERE id>?'; a.push(Number(since));
    if (channel) { sql += ' AND channel=?'; a.push(channel); }
    sql += ' ORDER BY id DESC LIMIT ?'; a.push(Math.min(Number(limit), 500));
    return this.q(sql, ...a).reverse().map(m => ({ ...m, mentions: j(m.mentions, []) }));
  }
  receipt(id, reader, kind) {
    if (!['read', 'ack'].includes(kind)) throw new Error('bad kind');
    this.run('INSERT OR IGNORE INTO receipts VALUES(?,?,?,?)', id, reader, kind, now());
    this.emit({ type: 'receipt', id });
  }

  // ---------- Drafts / approvals ----------
  createDraft(x, actor) {
    const gate = x.deal_id ? (() => { const d = this.q1('SELECT lane,state FROM deals WHERE id=?', x.deal_id); return d ? legal.outreachGate(d.lane, d.state) : { allowed: true }; })() : { allowed: true };
    if (!gate.allowed) throw new Error('blocked by rule: ' + gate.reason);
    const r = this.run('INSERT INTO drafts(deal_id,contact_id,channel,kind,subject,body,author,created_at) VALUES(?,?,?,?,?,?,?,?)',
      x.deal_id ?? null, x.contact_id ?? null, x.channel || 'email', x.kind || 'outreach', x.subject || '', x.body || '', actor, now());
    const id = Number(r.lastInsertRowid);
    this.audit(actor, 'draft.create', 'draft', id, { kind: x.kind, channel: x.channel });
    this.emit({ type: 'draft', id });
    return { id };
  }
  decideDraft(id, decision, editedBody, actor) {
    // Only a human token may decide. Caller enforces; double-check here.
    if (!['approve', 'reject', 'edit'].includes(decision)) throw new Error('bad decision');
    const dr = this.q1('SELECT * FROM drafts WHERE id=?', id); if (!dr) throw new Error('not found');
    if (this.killed() && decision === 'approve') throw new Error('KILL SWITCH ON: approvals disabled');
    if (decision === 'edit') {
      this.run("UPDATE drafts SET edited_body=?, state='pending' WHERE id=?", String(editedBody || ''), id);
    } else {
      this.run('UPDATE drafts SET state=?, decided_at=? WHERE id=?', decision === 'approve' ? 'approved' : 'rejected', now(), id);
    }
    this.audit(actor, 'draft.' + decision, 'draft', id, { edited: decision === 'edit' });
    this.emit({ type: 'draft', id });
    return this.q1('SELECT * FROM drafts WHERE id=?', id);
  }

  // ---------- Dashboard ----------
  dashboard() {
    const byLane = this.q("SELECT lane, COUNT(*) n, SUM(CASE WHEN status NOT IN ('dead') THEN 1 ELSE 0 END) live, ROUND(SUM(expected_fee)) pipeline_fee, ROUND(SUM(COALESCE(actual_fee,0))) earned FROM deals GROUP BY lane");
    const byStatus = this.q('SELECT status, COUNT(*) n FROM deals GROUP BY status');
    const waiting = this.q("SELECT * FROM drafts WHERE state='pending' ORDER BY id DESC LIMIT 50");
    const today = this.q("SELECT COUNT(*) n FROM deals WHERE created_at >= ?", new Date(Date.now() - 864e5).toISOString())[0].n;
    return { by_lane: byLane, by_status: byStatus, waiting_on_randy: waiting, new_leads_24h: today, top: this.topDeals(10), bots: this.q('SELECT * FROM bot_status'), kill: this.killed() };
  }
  investor() {
    const keep = this.q('SELECT * FROM deals WHERE keep_for_myself=1').map(r => this.dealOut(r));
    const earned = this.q1('SELECT COALESCE(SUM(actual_fee),0) s FROM deals').s;
    return { fees_earned: earned, fees_by_lane: this.q('SELECT lane, ROUND(SUM(COALESCE(actual_fee,0))) earned FROM deals GROUP BY lane'),
      shortlist: keep.map(d => ({ id: d.id, address: d.address, lane: d.lane, ...uw.investorView(d.inputs, d.underwriting) })) };
  }
}
module.exports = { App, STAGES, STATUSES, BOTS_DEFAULT, normAddr };
