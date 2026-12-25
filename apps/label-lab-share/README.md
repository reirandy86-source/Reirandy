# Label Lab share link service

A tiny Cloudflare Worker with one KV namespace. The Label Lab app uploads a client proof page here when the owner taps "Make a share link". The client opens the private link, sees the proof, and taps Approve or Changes (a plain form, no scripts). The owner reads the answers in the app.

Drafts only. Nothing is sent to anyone: the owner copies the link and sends it themselves.

## What it does
- POST /api/proof (needs the SHARE_KEY header): stores the page for 30 days, returns a private link and a delete token.
- GET /p/<id>: serves the page with a locked down policy (no scripts, no outside loading, no indexing, no referrer) and an answer form added.
- POST /p/<id>/answer: stores an answer (approved or changes, name, note up to 500 characters, 20 answers max).
- GET /api/proof/<id>/answers and DELETE /api/proof/<id>: need the delete token.
- Pages with scripts, iframes, javascript links or event handlers are refused. Max 700 KB.

## Set it up once (owner's own Cloudflare account)
1. `cd apps/label-lab-share`
2. `npx wrangler kv namespace create PROOFS` and paste the id into wrangler.toml
3. `npx wrangler secret put SHARE_KEY` and type a long random key (never put it in the repo or the board)
4. `npx wrangler deploy`
5. In Label Lab: Spec tab, Make a share link, enter the worker address and the key. They stay on that phone.

## Test
`node --test test.js` (7 tests, no Cloudflare account needed).

## Notes
Anyone with a link can see that one proof until it expires or is deleted. Links cannot be guessed (128 bit random). Do not put anything in a proof you would not show the client.
