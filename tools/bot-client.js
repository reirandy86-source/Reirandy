#!/usr/bin/env node
// Signed client for bots. Usage:
//   DEALDESK_URL=https://... BOT=muse BOT_SECRET=... node tools/bot-client.js POST /api/messages '{"channel":"shared","body":"hello"}'
// Library: const {call}=require('./bot-client'); await call('GET','/api/deals')
'use strict';
const crypto = require('crypto');
async function call(method, path, body) {
  const raw = body ? JSON.stringify(body) : '';
  const ts = Date.now(), nonce = crypto.randomUUID();
  const sig = crypto.createHmac('sha256', process.env.BOT_SECRET).update(`${ts}.${nonce}.${method}.${path.split('?')[0]}.${crypto.createHash('sha256').update(raw).digest('hex')}`).digest('hex');
  const r = await fetch(process.env.DEALDESK_URL + path, { method, body: raw || undefined, headers: { 'x-bot': process.env.BOT, 'x-ts': String(ts), 'x-nonce': nonce, 'x-sig': sig } });
  return { status: r.status, body: await r.json().catch(() => null) };
}
module.exports = { call };
if (require.main === module) call(process.argv[2], process.argv[3], process.argv[4] && JSON.parse(process.argv[4])).then(r => console.log(JSON.stringify(r, null, 2)));
