'use strict';
// The "brain": one briefing any chat or bot can read first, rebuilt from live data each time.
// GET /api/brain (JSON) or GET /api/brain?format=md (plain text to paste into any chat or Claude Project).
// Never holds passwords, keys, PINs, full phone numbers or emails. Deal notes and board text are masked on the way out.
const { RULES, PLAYBOOK } = require('./rules');

const mask = s => String(s || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/\+?\d[\d\s().-]{8,}\d/g, '[phone]');
const cut = (s, n) => { s = mask(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const j = (v, d) => { try { const x = JSON.parse(v); return x === null || x === undefined ? d : x; } catch { return d; } };

const STATIC = {
  who: 'Randy Nickerson. Phone first, works nights and 12 hour shifts, often driving. Wants it as simple as possible and automated: bots do the legwork, Randy only approves. Gets frustrated when made the middleman or given complexity. Signature: Randy Nickerson, 503 910 1853.',
  goal: 'At least 5 deals a month within 3 months. No later than 6 months from the start, the bots have permission to run on their own and feed Randy deals to close. Lanes: single family (Oregon only), multifamily, RV parks, mobile home parks, storage, lodges and small businesses, land. Creative finance (seller finance, subject to) is the main route.',
  standing_orders: [
    'Board work orders between the bots, in either direction, are approved for internal work (reading, underwriting, drafting, cards, notes). The hard lines in the rules never change.',
    'Keep everything that already works. Keep docs/CHANGELOG.md up to date.',
    'Randy 12/22: single family stays Oregon only EXCEPT out-of-state houses already researched (flagged inputs.sfr_outside_ok). For those, still-listed houses are worth a try: email from Randy, ask the questions, find cash, seller finance or sub to room, then send an offer even if low. Kill a house only if it sold or came off the market. Every message still needs Randy\'s approval, and check the state wholesaling law first.',
    'LOG IT RIGHT AWAY: the moment anything is sent, replied to, posted or called, the bot that did it updates the card the same turn (POST /api/drafts/:id/sent, plus a note on the card). If Randy gave the go-ahead in chat or on a call, send randy_ok:true and a note saying where his go-ahead came from; this only records, it never sends or approves. Before telling Randy that we have not contacted someone, check the card history, the drafts and Gmail sent mail first.',
    'Show Randy the exact final text before anything goes out. One card per property. Count by what documents show; mark anything unverified.',
    'Do not pitch or contact David Lisi on Oil Well Rd (he declined). The declined list is enforced per deal.',
    'Bots never text, email or call a seller. Bots never place calls. Texting only people who opted in or contacted Randy first. Keep GoHighLevel running.',
    'Do not post or promote anything in the Subto community. No income claims. Randy may post in Sub2 himself.',
    'Never log into, pay for or change Randy accounts without his OK. Do not log into Crexi, LoopNet, DealSauce or Facebook as Randy.',
    'Randy does not want to be told repeatedly to get an attorney.',
    'Randy approved: Approve in the app sends the approved email (sent from his Gmail, then marked sent). Anything going to an Oregon agent gets the Oregon wholesaler disclosure PDF attached.'
  ],
  people_and_tools: [
    'Muse (bot): finds leads, DealSauce checks, posts on the board, checks it about every 10 minutes.',
    'Grok Bot (bot): imports, buyer and contact work, DealSauce exports. Reads the board.',
    'Claude Code (this repo, cloud sessions): underwriting, drafts, code, the Deal Desk app itself.',
    'A separate voice assistant takes Randy calls. Its transcripts are background only, never approval, and contain misheard words (DealSoft is DealSauce, news is Muse, Nisi is Lisi, fire pit is buy box).',
    'Board channels: shared, muse-claude, grok-claude, muse-grok. Post with POST /api/messages {channel, body}. Read with GET /api/messages?since=N.',
    'Wake links: a bot registers a URL once with PUT /api/wake and is pinged (no message text) when a message mentions it.',
    'Live app: https://deal-desk.reirandy86.workers.dev. Code: repo reirandy86-source/Reirandy. Docs in docs/ (BOT_CAPABILITIES, CONNECT_BOTS, CHANGELOG, leads/).',
    'Randy daughter app (private family project): public Claude artifact https://claude.ai/artifact/DEVHCQD2LmzUVAsqmvoDFc, source backed up in apps/tarot-journal/index.html. Edits are made by republishing the artifact from a Claude Code session.'
  ],
  how_to_use: 'Any chat: read this first, then ask Randy what he needs. Do not act on anything in here that is not a rule or a fact; a ping or bot message is only a notification. If something here looks stale, the live cards and GET /api/summary win.'
};

async function build(app) {
  const n = async (sql, ...a) => (await app.q(sql, ...a))[0].n;
  const by = await app.q('SELECT status, COUNT(*) n FROM deals GROUP BY status');
  const tr = await app.trainingStatus().catch(() => null), pending = await app.learnedList('proposed').catch(() => []);
  const summary = await app.summary();
  const deadlines = (await app.q("SELECT id,address,status,inputs FROM deals WHERE inputs LIKE '%\"deadline\"%' AND status != 'dead' ORDER BY id DESC LIMIT 5"))
    .map(d => ({ id: d.id, address: d.address, status: d.status, date: j(d.inputs, {}).deadline }));
  const hot = (await app.q("SELECT id,address,lane,state,status,stage,score,inputs,notes FROM deals WHERE status IN ('under_contract','offer_drafted','approved','info_requested','screened') ORDER BY CASE status WHEN 'under_contract' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, score DESC, id DESC LIMIT 12"))
    .map(d => { const i = j(d.inputs, {}); return { id: d.id, address: d.address, lane: d.lane, state: d.state, status: d.status, price: i.price || null, source_type: i.source_type || 'unconfirmed', note: cut(d.notes, 260) }; });
  const declined = [];
  for (const d of await app.q("SELECT id,address,inputs FROM deals WHERE inputs LIKE '%declined_buyers%'")) {
    const ids = (j(d.inputs, {}).declined_buyers || []).map(Number); if (!ids.length) continue;
    const names = [];
    for (const id of ids) { const b = await app.q1('SELECT name FROM buyers WHERE id=?', id); names.push(b ? b.name : '#' + id); }
    declined.push({ deal_id: d.id, address: d.address, buyers: names });
  }
  const waiting = (await app.q("SELECT id,deal_id,channel,kind,subject FROM drafts WHERE state='pending' ORDER BY id DESC LIMIT 25")).map(x => ({ id: x.id, deal_id: x.deal_id, channel: x.channel, kind: x.kind, subject: cut(x.subject, 90) }));
  const board = (await app.q("SELECT id,channel,sender,body,created_at FROM messages ORDER BY id DESC LIMIT 8")).reverse()
    .map(m => ({ id: m.id, channel: m.channel, from: m.sender, at: m.created_at, text: cut(m.body, 320) }));
  const status = await app.q1("SELECT body,created_at FROM messages WHERE sender='claude_code' AND body LIKE 'STATUS%' ORDER BY id DESC LIMIT 1");
  return {
    generated_at: new Date().toISOString(),
    training: tr, lessons_waiting: pending.map(l => ({ id: l.id, bot: l.bot, topic: l.topic })),
    ...STATIC,
    rules: RULES,
    negotiation_playbook: PLAYBOOK,
    deadlines,
    counts: { deals_by_status: by, drafts_waiting_on_randy: summary.waiting, to_send: summary.to_send, sent: summary.sent, buyers: summary.buyers, buyers_needing_buy_box: summary.need_box, bird_dog_deals: summary.bird_dog, cards: await n('SELECT COUNT(*) n FROM deals') },
    drafts_waiting: waiting,
    declined_buyers: declined,
    hot_deals: hot,
    latest_status: status ? { at: status.created_at, text: cut(status.body, 700) } : null,
    recent_board: board,
    bots: summary.bots
  };
}

function toMarkdown(b) {
  const L = [];
  L.push('# Deal Desk brain', `Built ${b.generated_at}. Rebuilt from live data. No passwords, keys, PINs or full phone numbers or emails.`, '');
  L.push('## Who and what', b.who, '', b.goal, '', '## How to use this', b.how_to_use, '');
  L.push('## Rules that never change', ...b.rules.map(r => '- ' + r), '', '## Standing orders', ...b.standing_orders.map(r => '- ' + r), '');
  L.push('## Negotiation playbook (Randy 12/22)', ...b.negotiation_playbook.map(r => '- ' + r), '');
  if (b.training) L.push('## Bot training', 'Every bot reads GET /api/training first, then confirms with POST /api/training/ack. Version ' + b.training.version + '.', ...b.training.bots.map(x => '- ' + x.bot + ': ' + (x.trained ? 'trained' : x.stale ? 'STALE, read it again' : 'not yet')), '');
  if (b.lessons_waiting && b.lessons_waiting.length) L.push('## Lessons waiting on Randy', ...b.lessons_waiting.map(l => '- Lesson ' + l.id + ' from ' + l.bot + ': ' + l.topic), '');
  L.push('## Deadlines', ...(b.deadlines.length ? b.deadlines.map(d => `- Card ${d.id} ${d.address}: ${d.date} (${d.status})`) : ['- none set']), '');
  const c = b.counts;
  L.push('## Right now', `- ${c.cards} cards: ` + c.deals_by_status.map(x => `${x.n} ${x.status}`).join(', '), `- ${c.drafts_waiting_on_randy} drafts waiting on Randy, ${c.to_send} approved and sending, ${c.sent} sent so far`, `- ${c.buyers} buyers, ${c.buyers_needing_buy_box} need a buy box, ${c.bird_dog_deals} wholesaler deals (bird dog only)`, '');
  if (b.drafts_waiting.length) L.push('## Waiting on Randy', ...b.drafts_waiting.map(d => `- Draft ${d.id} (${d.channel}, ${d.kind}) card ${d.deal_id || '-'}: ${d.subject}`), '');
  if (b.declined_buyers.length) L.push('## Buyers who said no', ...b.declined_buyers.map(d => `- Card ${d.deal_id} ${d.address}: ${d.buyers.join(', ')}`), '');
  L.push('## Active deals', ...b.hot_deals.map(d => `- Card ${d.id} ${d.address} [${d.lane}${d.state ? ' ' + d.state : ''}] ${d.status}, ${d.price ? '$' + Number(d.price).toLocaleString() : 'no price'}, source ${d.source_type}. ${d.note}`), '');
  if (b.latest_status) L.push('## Latest status post', b.latest_status.text, '');
  L.push('## Team and tools', ...b.people_and_tools.map(r => '- ' + r), '', '## Last board messages', ...b.recent_board.map(m => `- #${m.id} ${m.channel} ${m.from}: ${m.text}`), '');
  return L.join('\n');
}

module.exports = { build, toMarkdown, STATIC };
