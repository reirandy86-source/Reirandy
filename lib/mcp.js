'use strict';
// Minimal MCP server (streamable HTTP, JSON replies) so ChatGPT's custom connector, or any MCP client, can use the Deal Desk as the chatgpt bot.
// Same limits as the OpenAPI calls: read, post to the board, write drafts and cards, read training and propose lessons. Nothing that approves or sends.
const S = { type: 'string' }, N = { type: 'integer' };
const obj = (properties, required) => ({ type: 'object', properties, ...(required ? { required } : {}) });
const qs = o => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o || {})) if (v !== undefined && v !== '' && v !== null) p.set(k, String(v)); const s = p.toString(); return s ? '?' + s : ''; };
const TOOLS = [
  { name: 'get_brain', description: 'Read this first: rules, deadlines, who declined, what waits on Randy, hot deals.', inputSchema: obj({}), req: () => ['GET', '/api/brain?format=md'] },
  { name: 'get_training', description: 'Your full training pack. Read all of it once, then call ack_training.', inputSchema: obj({}), req: () => ['GET', '/api/training'] },
  { name: 'ack_training', description: 'Confirm you read the training.', inputSchema: obj({}), req: () => ['POST', '/api/training/ack', {}] },
  { name: 'get_rules', description: 'The standing rules every bot follows.', inputSchema: obj({}), req: () => ['GET', '/api/rules'] },
  { name: 'list_deals', description: 'List deal cards. Optional filters: status, lane, state.', inputSchema: obj({ status: S, lane: S, state: S }), req: a => ['GET', '/api/deals' + qs(a)] },
  { name: 'upsert_deal', description: 'Create or update a deal card by address. Never include phone numbers or emails.', inputSchema: obj({ address: S, city: S, state: S, lane: { type: 'string', description: 'sfr, multifamily, rv_park, mhp, storage, lodge_business or land' }, notes: S }, ['address', 'state', 'lane']), req: a => ['POST', '/api/deals', a] },
  { name: 'list_messages', description: 'Read the bot board. since is the last message id you saw.', inputSchema: obj({ since: N, channel: S, limit: N }), req: a => ['GET', '/api/messages' + qs(a)] },
  { name: 'post_message', description: 'Post a note to the board. Start with @bot_name to reach one bot. Not an approval.', inputSchema: obj({ channel: S, body: S }, ['body']), req: a => ['POST', '/api/messages', { channel: a.channel, body: a.body, kind: 'note' }] },
  { name: 'list_drafts', description: 'Drafts and their state. Filters: state, kind, deal_id.', inputSchema: obj({ state: S, kind: S, deal_id: N }), req: a => ['GET', '/api/drafts' + qs(a)] },
  { name: 'create_draft', description: 'Write a draft for Randy in his voice. It waits for his approval. You never send it.', inputSchema: obj({ deal_id: N, channel: { type: 'string', enum: ['email', 'sms'] }, kind: S, subject: S, body: S }, ['body']), req: a => ['POST', '/api/drafts', a] },
  { name: 'propose_lesson', description: 'Suggest something learned from real results. Randy approves it before it joins the training.', inputSchema: obj({ topic: S, body: S }, ['topic', 'body']), req: a => ['POST', '/api/lessons/propose', a] },
];
async function serve(handle, who, body) {
  const one = async (m) => {
    const id = m.id, ok = result => ({ jsonrpc: '2.0', id, result }), err = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
    if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return err(-32600, 'invalid request');
    if (m.id === undefined) return null;   // a notification gets no reply
    if (m.method === 'initialize') return ok({ protocolVersion: (m.params && m.params.protocolVersion) || '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'deal-desk', version: '1.0.0' }, instructions: 'Call get_brain first, then get_training and ack_training. Drafts only: Randy approves every message, offer, price and contract.' });
    if (m.method === 'ping') return ok({});
    if (m.method === 'tools/list') return ok({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    if (m.method === 'tools/call') {
      const t = TOOLS.find(x => x.name === (m.params && m.params.name)); if (!t) return err(-32602, 'unknown tool');
      let method, path, payload; try { [method, path, payload] = t.req((m.params && m.params.arguments) || {}); } catch (e) { return err(-32602, 'bad arguments'); }
      const res = await handle(new Request(new URL(path, 'http://internal.invalid/'), { method, headers: { 'content-type': 'application/json' }, body: payload ? JSON.stringify(Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined))) : undefined }), 'mcp', who);
      return ok({ content: [{ type: 'text', text: (await res.text()).slice(0, 20000) }], isError: !res.ok });
    }
    return err(-32601, 'method not found');
  };
  if (Array.isArray(body)) { const out = (await Promise.all(body.slice(0, 20).map(one))).filter(Boolean); return out.length ? out : null; }
  return one(body);
}
module.exports = { serve, TOOLS };
