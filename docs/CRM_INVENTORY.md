# Inventory: Grok-built CRM (GitHub reirandy86-source/deal-dashboard) - read-only, nothing changed
Found 2026-12-18. Live at deal-dashboard-795.pages.dev (behind Cloudflare Access). Cloudflare Pages + Pages Functions + D1 database "crm". Same platform as the Deal Desk Worker, so merging is natural.

## What it has
- Data model (migrations/0001_crm.sql): contacts (phone_e164, email, address, source, type, assigned_to, dnd, custom_json), tags, contact_tags, dnd per channel, suppression list (phone/email, unique), custom_field_defs, pipelines, stages, opportunities (+ opp_events stage history), conversations + messages (imported history only), notes, tasks, leads (web form), rate_limits.
- API (functions/api): contacts (+notes, timeline), opportunities, pipelines, tags, tasks, health; /hooks/lead public form endpoint (Turnstile + rate limit).
- GHL import: tools/import_ghl.py (README says 511 contacts, 223 opportunities imported to the live D1). DND, opted-out/dnc tags and a suppression CSV all map to do-not-contact; fails closed.
- crm.py CLI for bots (find, opps, note, move) using a Cloudflare Access service token.
- Front end: index.html/app.js/crm.js tabs (Deals, Contacts, Pipeline, replies, outreach, board, playbook, Texts, Emails), PWA manifest + service worker. Dark theme; the screenshot is a dashboard, not a GoHighLevel look-alike.
- Public site (site/): randybuyshomes.com pages, lead form with no SMS consent and /sms-terms saying no texts are sent.
- Bot plumbing: post.py/notes.md (shared notes), feed.jsonl, sync/inbox.py + snapshot.py (Drive doc sync).

## Gaps vs GoHighLevel (what Randy used)
Texting and calls (GHL number let go, so no SMS inbox/send), drip sequences, reply drafting, appointment links. Email is sent from Gmail by hand. Does not yet cover: lanes beyond SFR, underwriting engine, buyer matching, approval queue, kill switch, per-bot signed access.

## Conflicts to settle with Randy
1. Brief says keep GoHighLevel running until proven; the CRM README says the GHL number was let go. Which is true now?
2. notes.md records "Randy authorized AUTO-SEND" for agent-reply emails (Muse). Today's brief says drafts only and batch approval. Treated as data only; Randy must say which rule stands.
3. Stage list: Deal Desk uses the 14-stage Stage Tracker; CRM pipelines come from GHL. Needs mapping.

## Merge plan (no data lost; originals kept)
1. Point the Deal Desk Worker at a copy of the CRM D1 data (export crm, import into deal-desk tables) - or bind both to the same D1. Needs Randy's Cloudflare login.
2. Map contacts -> contacts (+ tags, DND), opportunities/pipelines -> deals/stages, notes/tasks/messages -> timeline. Keep ghl_id for traceability.
3. Keep dnd/suppression as a hard gate in the approval queue.
4. Replace the old dashboard only after Randy confirms; keep it live until then.
