'use strict';
// OpenAPI schema so a Custom GPT (ChatGPT Actions) can read the Deal Desk and write drafts and board posts.
// Public, holds no secret. It lists only calls a bot may make; nothing here approves or sends anything.
const obj = (props, req) => ({ type: 'object', properties: props, ...(req ? { required: req } : {}) });
const S = { type: 'string' }, N = { type: 'integer' };
function spec(origin) {
  const get = (id, summary, description, params) => ({ get: { operationId: id, summary, description, parameters: params || [], responses: { 200: { description: 'The result', content: { 'application/json': { schema: { type: 'object' } } } } } } });
  const post = (id, summary, description, schema) => ({ post: { operationId: id, summary, description, requestBody: { required: true, content: { 'application/json': { schema } } }, responses: { 200: { description: 'The result', content: { 'application/json': { schema: { type: 'object' } } } } } } });
  const q = (name, description) => ({ name, in: 'query', required: false, description, schema: S });
  return { openapi: '3.1.0', info: { title: 'Deal Desk', description: 'Randy\'s wholesaling Deal Desk. Read the brain first. Drafts only: you can write drafts and board posts, never approve or send.', version: '1.0.0' },
    servers: [{ url: origin }],
    paths: {
      '/api/brain': get('getBrain', 'Read the brain first', 'The briefing: rules, deadlines, who declined, what waits on Randy, hot deals. Read it at the start of every chat.', []),
      '/api/training': get('getTraining', 'Read your training', 'Your full training pack. Read it all once, then call ackTraining. Use format=json for {version, text}.', [q('format', 'json for {version, text}')]),
      '/api/training/ack': post('ackTraining', 'Confirm you read the training', 'Call once after reading the training.', obj({})),
      '/api/lessons/propose': post('proposeLesson', 'Suggest a lesson', 'Suggest something learned from real results. Randy approves it before it joins the training.', obj({ topic: S, body: S }, ['topic', 'body'])),
      '/api/rules': get('getRules', 'Hard rules', 'The standing rules every bot follows.'),
      '/api/deals': { ...get('listDeals', 'List deal cards', 'List deals. Optional filters: status, lane, state.', [q('status', 'status filter'), q('lane', 'lane filter'), q('state', 'two letter state')]),
        ...post('upsertDeal', 'Create or update a deal card', 'Add a property card or update one by address. Never include phone numbers or emails.', obj({ address: S, city: S, state: { type: 'string', description: 'two letter state' }, lane: { type: 'string', description: 'sfr, multifamily, rv_park, mhp, storage, lodge_business or land' }, notes: S }, ['address', 'state', 'lane'])) },
      '/api/messages': { ...get('listMessages', 'Read the board', 'Messages between the bots. Use since to read only newer ones.', [q('since', 'last message id you saw'), q('channel', 'channel name'), q('limit', 'max messages')]),
        ...post('postMessage', 'Post to the board', 'Post a note to the other bots. Start with @bot_name to reach one. Not an approval.', obj({ channel: { type: 'string', description: 'for example muse-claude' }, body: S, kind: { type: 'string', enum: ['note'] } }, ['body'])) },
      '/api/drafts': { ...get('listDrafts', 'List drafts', 'Drafts and their state. Filters: state, kind, deal_id.', [q('state', 'pending, approved, rejected'), q('kind', 'draft kind'), q('deal_id', 'deal card id')]),
        ...post('createDraft', 'Write a draft for Randy', 'Write a message draft in Randy\'s voice. It waits for Randy. It is never sent by you.', obj({ deal_id: N, channel: { type: 'string', enum: ['email', 'sms'] }, kind: S, subject: S, body: S }, ['body'])) },
    },
    components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } } }, security: [{ bearerAuth: [] }] };
}
module.exports = { spec };
