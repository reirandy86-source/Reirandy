# Deal Desk
Phone-first wholesaling pipeline: bot message board, deals DB, shared underwriting, approval queue.
Run: `node server.js` (Node 22+, no npm deps). First run writes `data/secrets.json` (PIN + bot secrets, gitignored; never paste it). Open `http://localhost:8787`, add to home screen.
Test: `node --test test/all.test.js`
Deploy (free): see docs/DEPLOY_CLOUDFLARE.md (Cloudflare Worker + D1). Or any Node 22 host.
API: bots sign requests (`tools/bot-client.js`); Randy uses PIN login. Read-only bots cannot write. Only Randy's session can approve/edit/reject drafts or hit the kill switch.
Rules enforced in code: drafts only (nothing sends); SFR Oregon-only, other lanes open; phones/emails stored only as hash + masked; knowledge text immutable; every write audited.
See docs/ for bot capabilities, inventory and changelog.
