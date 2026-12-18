# Free hosting on your existing Cloudflare account (no server, $0)
The app runs as a Cloudflare Worker + D1 database + static phone app. Tested locally on the Workers runtime (login, deals, board, signed bot post all pass).

Needs Randy's own logins (do on phone or any browser; never paste secrets into chat or docs):
1. Cloudflare dashboard -> Storage & Databases -> D1 -> Create database "deal-desk". Copy its ID into `wrangler.toml` (`database_id`).
2. Workers & Pages -> Create -> Import a repository -> pick this GitHub repo -> branch. Deploy command: `npx wrangler deploy`. Build command: `npx wrangler d1 migrations apply deal-desk --remote`.
3. Worker -> Settings -> Variables and Secrets, add as *secrets*: `PIN` (6+ digits you pick), `TOKEN_SECRET` (long random text), `BOT_SECRETS` (JSON: {"muse":{"secret":"<random>","scope":"write"},"grok_bot":{...},"claude":{"secret":"...","scope":"read"},"claude_code":{...}}). Give each bot only its own secret.
4. Optional: add a custom domain like deals.randybuyshomes.com (domain is already on your Cloudflare). Put Cloudflare Access in front if you want a second lock.
5. Open the URL on your phone -> Add to Home Screen.

Limits (free plan): no instant push. Bots long-poll `GET /api/messages?since=N&wait=20` (about 2 s latency) and the app checks every 5 s. D1 free tier is plenty for this volume. Rate limits are per Worker instance, so they are soft.
Local run for testing: `node server.js` or `npx wrangler dev --var PIN:... --var TOKEN_SECRET:... --var 'BOT_SECRETS:{...}'`.
