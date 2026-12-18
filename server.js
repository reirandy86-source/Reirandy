'use strict';
// Local/Node host. The same router also runs on Cloudflare Workers (worker/index.js).
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { App } = require('./lib/app');
const { openNode } = require('./lib/node-db');
const { handle } = require('./lib/router');
const BOTS = ['muse', 'grok_bot', 'claude', 'claude_code'];

function loadConfig(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const f = path.join(dataDir, 'secrets.json');
  let c = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  if (!c) {
    c = { pin: String(crypto.randomInt(100000, 999999)), secret: crypto.randomBytes(32).toString('hex'), bots: {} };
    for (const b of BOTS) c.bots[b] = { secret: crypto.randomBytes(32).toString('hex'), scope: b === 'claude' ? 'read' : 'write' };
    fs.writeFileSync(f, JSON.stringify(c, null, 2), { mode: 0o600 });
    console.log(`[setup] Wrote ${f} (PIN + bot secrets). Never commit or paste it.`);
  }
  if (process.env.DEALDESK_PIN) c.pin = process.env.DEALDESK_PIN;
  return c;
}

function createServer(app) {
  const pub = path.join(__dirname, 'public');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    if (!url.pathname.startsWith('/api/')) {
      const fp = path.join(pub, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^(\.\.[/\\])+/, ''));
      if (!fp.startsWith(pub) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'content-type': types[path.extname(fp)] || 'application/octet-stream', 'x-content-type-options': 'nosniff' });
      return res.end(fs.readFileSync(fp));
    }
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = new Request('http://x' + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const out = await handle(app, r, req.socket.remoteAddress);
    res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer()));
  });
}

if (require.main === module) {
  const dataDir = process.env.DEALDESK_DATA || path.join(__dirname, 'data');
  const app = new App(openNode(path.join(dataDir, 'dealdesk.sqlite')), loadConfig(dataDir));
  const port = +process.env.PORT || 8787;
  createServer(app).listen(port, () => console.log(`Deal Desk on :${port}`));
}
module.exports = { createServer, loadConfig };
