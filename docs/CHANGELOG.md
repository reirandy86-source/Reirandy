# Changelog (for Randy)

## 2026-12-18 - Milestone 1 core (new app; nothing existing was touched)
- NEW: Deal Desk app (Node, SQLite file DB, phone PWA). Message board, deals DB with dedupe, shared underwriting, approval queue, kill switch, audit log, investor view, knowledge base tables.
- NO existing tool was changed, replaced or deleted. Existing Drive docs and sheets were only read.

### Open: formula parity (must do before trusting numbers)
The Creative Finance Deal Checker .xlsx was NOT found in Drive (only its launch-kit doc). The engine uses standard formulas.
Verified so far against the Deal Pipeline Stage Tracker sample numbers: La Costa $511/mo, Conway $861/mo, Clearview $1,684/mo, E Main $686/mo, Goethe $276/mo interest-only (see test/all.test.js).
TODO: Randy drops the .xlsx -> compare every output cell -> only then mark "identical".

### Not built yet
Lead lanes (Gmail/Facebook/DealSauce/Crexi), 183-lead load (packet text lives in the 126K "04 MUSE BRIEF" doc; needs a parsing pass that keeps phones/emails masked), buyer-pitch auto-drafting beyond a template, push notifications, passkey login (PIN for now), GoHighLevel / Grok CRM inventory, knowledge ingestion, actual sending (nothing sends: approving only marks a draft approved).
- [ ] Grok comping rules: request queued on board (channel grok-claude, @grok_bot) at first server start. Adopt rules into lib/underwrite.js comps step once received; show comp count/confidence per deal; hold offers when thin.
