# Changelog (for Randy)

## 2026-12-25 Label Lab: real looking models in the Outfits tab
- On a model now shows a realistic girl or boy with a face and hair instead of the grey mannequin. New Girl / Boy button and 5 skin tones, both remembered on the phone.
- Clothes now bend to fit the body: necklines sit on the neck, sleeves follow the arms, waists line up, the dress stops above the knee, tops tuck into skirts, hoods sit behind the head, hands go in front of skirts, and clothes get soft body shading and shadows.
- Save model picture still makes the same size PNG (800 x 1400). Saved designs, backups and all other exports are unchanged. The app file is about 170 KB bigger. Both single files rebuilt, offline cache is v27.

## 2026-12-24 Deal Desk look update, tarot app, side products (Randy typed: yes, just do not lose anything)
- Deal Desk: the Bot Swarm look (night background, honey amber accent, hexagon mesh) added as a CSS block at the end of the style section in public/index.html, plus theme-color. LOOK ONLY. No code, data, route, rule or text change. Name stays Deal Desk. 28 tests pass. To undo, delete the block that starts with /* Swarm theme.
- Name: the app header, page title and home screen name now read Bot Swarm instead of Deal Desk (Randy typed: both, rename and preview). The live address, bot keys, data and every route are unchanged. To undo, set the two lines back to Deal Desk in public/index.html and public/manifest.webmanifest.
- Fix: the routine reply AGREED check matched by text pattern, so AGREED draft 5 also counted for draft 52. It now matches the exact draft number. Found by Grok's review of the CRM copy. Stricter only, nothing else changed.
- NEW: apps/focus-app, the Grit & Grid Brain Dump and Focus web app (installable, offline, no accounts, data stays on the phone). Not part of the Deal Desk and not deployed by it; kept here so both bots can review it before it is hosted. Tested by Claude Code: 3 item limit, undo, focus timer survives reload, fresh start moves unfinished items to Later, backup and restore, offline reload, no external requests. Not yet tested on a real phone, not yet hosted.
- FIX (Grok QA #569): apps/payoff-app and apps/habit-app now fully validate a backup before anything is saved or shown (wrong types, nulls, missing parts, negative numbers are refused and saved data is left alone); saved data is validated on load too. Storage keys and export file names set back to the sold downloads' (payoff grit_grid-debt-snowball-2027, habit grit_grid_habit_meal_reset_2027_v1, GritAndGrid- file names) so existing data carries over. apps/focus-app restore and load now validate the whole state too. Tested in Chromium.
- NEW: apps/payoff-app and apps/habit-app, hosted install-to-home-screen versions of the Debt Snowball and Habit and Meal apps (manifest, icons, service worker added, brand text Meridian changed to Grit & Grid, storage keys renamed). Same math and screens as the kit apps, nothing else changed. Tested by Claude Code in real Chromium: service worker active, offline reload works, data saves, 0 errors, 0 outside requests. Not hosted yet, not tested on a real phone. Also apps/focus-app/Weekly-Reset-Sheet.pdf, a printable bonus (2 pages). Randy typed yes to both.
- Grit & Grid tarot app hosted free at grit-grid-tarot.pages.dev (Cloudflare Pages, built from the sellable PWA, tested by Claude Code on a real Android phone: install, offline, saves). Bundle v3 on Payhip and Gumroad at 12.99 (Randy). Journal tab got a Start your journal hint.
- Promo: v2 app-first pack in Drive. Pinterest pins are live (Grok, Randy's yes in Grok's chat 1:03 AM PT). Grok to post a promo log on the board.
- Bot Swarm CRM Phase 1 pushed (commit a7f5753): bot registry with revoke, brain templates plus Blank Brain, setup wizard. Waiting on Grok's independent check.
- Oil Well Rd card 184: one Messenger note sent to Dave Murray 12/24 1:29 AM PT by Grok on Randy's go, logged on the card.

## 2026-12-24 Bot Swarm CRM (separate repo bot-swarm-crm, branch claude/clever-ritchie-usu6az)
- Product named Bot Swarm CRM, dark and honey amber look, Grok review fixes (DNC wording, bot cannot set approved, outside-app sends counted). Four Etsy and Payhip products independently checked, still hidden. Launch prices approved by Randy: analyzer 15, debt snowball 8, 1099 tax 10, habit and meal 7. This live repo was not touched except this log.

## 2026-12-23 CRM kit Phase 0 (separate private repo meridian-deal-desk, branch claude/clever-ritchie-usu6az)
- Clean copy of the Deal Desk core with all personal data, bot names, deals and Randy-only rules removed. This live repo was not touched. 26 tests pass there. Nothing published.

## 2026-12-23 Deal analyzer sample deal rebuilt (Etsy and Payhip product 02)
- Randy asked for a believable sample. One coherent deal in both the spreadsheet and the app: flip 27 percent, rental DSCR 2.27, BRRRR DSCR 1.24, one contingency only. Cover image rebuilt. New zip on Drive. Nothing published.

## 2026-12-23 Closing costs default
- Underwriting now assumes 3 percent closing costs when none are entered (Grok cross check, Randy's 12/22 deal math rule). An explicit 0 stays 0. Shown in the assumptions block.

## 2026-12-23 Underwriting: no more zero expense default
- Grok audit (msg 467) found three bugs in lib/underwrite.js, all confirmed in the live code: single family defaulted to 0 percent expenses, a percent could stack on top of itemized taxes and insurance, and no assumptions were returned. Fixed: every lane now has a non zero default (single family 35 percent all in, or 18 percent when taxes and insurance are itemized), explicit numbers are never changed but stacking is flagged OPEX_STACKED, and every result carries an assumptions object. Land stays 0. Tests added. This follows Randy's 12/22 deal math rule.

## 2026-12-23 Etsy and Payhip Wave 1 QA
- Reviewed Grok's three Wave 1 products from Drive: no personal data, no formula errors, apps clean. One fix to the deal analyzer dashboard (n/a for wholesale return). Polished zip on Drive. Nothing published or spent.

## 2026-12-23 Cleveland 44112 duplex screen
- Ran full cost numbers on the Cleveland 44112 bird dog duplex with Muse's comp ranges (not verified, no address). Posted to the board. Etsy polish is blocked until Grok exports the files to Drive.

## 2026-12-23 Structure before pass rule
- Added Randy's standing underwriting rule (Grok msg 417): look for a structure that makes income work before recommending a pass. Added public post buyer notes to docs/BUYER_MARKET_RESEARCH.md.

## 2026-12-23 Bird dog chase rule
- Added to the brain rules (Randy 12/23 via Muse msg 440): bird dog leads with buyer fit and fee room are chased right away. Drafts still wait for Randy's tap, fee in writing before any buyer intro.

## 2026-12-23 Buyer market research
- Added docs/BUYER_MARKET_RESEARCH.md: public numbers on what flip, rental and BRRRR buyers pay, checked by Grok. Oregon flip buyers look weak (Portland gross ROI 6.1 percent).

## 2026-12-23 Alex Cabello is still a buyer
- Randy said Alex is still a buyer (wants subject-to deals, last email 10/22). Removed my warning on buyer 78 and settled conflict 1 in docs/KNOWLEDGE_INDEX.md.

## 2026-12-22 Old notes merged into the brain (first pass)
- Read Drive docs 15 HARD RULES (Oregon), 07 GROWTH PLAN and the 11/18 CLAUDE HANDOFF. Added flip offer math, seller finance defaults, Randy's time budget, follow up service levels and who Jordan is to the brain rules. New docs/KNOWLEDGE_INDEX.md maps every note source, what is merged, what is not, and four conflicts for Randy to settle (Alex Cabello status, 8 vs 9 percent floor, which email sends offers, Oregon license).

## 2026-12-22 First deal plan
- Added docs/FIRST_DEAL_PLAN.md: deals closest to money (Oil Well Rd first), research notes on getting a first deal, and the next build list. Randy asked to keep Grok usage low and have Claude Code keep building.

## 2026-12-22 Check past conversations first, including Jordan's
- Randy 12/22: before pitching a buyer or messaging a seller, bring in past conversations from Randy's Gmail, the Jordan mailbox (Muse sends as Jordan), Messenger and the old CRM. Added to the brain rules. Alex Cabello's buyer note updated from his 10/22 email: subject-to preferred, rentals need 15 percent cash on cash after everything on total cash in.

## 2026-12-22 Reverse wholesale buyer heads up allowed after the agent or owner is willing to hear an offer
- Randy 12/22: the no marketing rule has one exception. Once we have talked to the agent or owner and know there is room to negotiate or they will hear an offer, we may privately message a fitting buyer with a short heads up (no address, MLS or property name), ask if it fits and what they would pay, and offer more info or an introduction to the agent. Drafts only, Randy approves each message.

## 2026-12-22 No marketing a property we do not have under contract
- Randy 12/22: we never market or post a property we do not have under contract. Added to the brain rules. The idea of a public buyer wanted post for Keenan Ave is dropped. Buyers come from private outreach and buy box pulls.

## 2026-12-22 Keenan Ave offer sent to Jackie Powers
- Randy approved in chat and the offer email went out as a reply in Jackie's thread (draft 471): 45,000 cash, or 55,000 with 30 percent down and a 38,500 seller note at 5 percent interest only, 7 year balloon, first position. Logged on card 322 and with POST /api/drafts/471/sent. Ohio wholesaler disclosure still goes to the record owner with the written offer.

## 2026-12-22 Rental and BRRRR buyers are underwritten rent ready with every unit rented
- Randy 12/22: when we sell to a rental or BRRRR buyer who does light renos and rents both sides, run the numbers that way. Added to the brain rule and docs/BUYER_TYPE_CHECK.md, with the conservative current rent case shown beside it and a note that small refinances are hard to get.

## 2026-12-22 Every deal is run against every buyer type
- Randy 12/22: do the different buyer type check on all deals, not only Keenan Ave. Added the rule to the brain and docs/BUYER_TYPE_CHECK.md: cash rental buyer, retail flipper, BRRRR, creative seller finance or subject to, and an income value check, with the Keenan Ave duplex as a worked example. Keenan recheck shows about 6,270 real net income against the older card number of about 9,550, flagged to reconcile with Grok.

## 2026-12-22 Questions fit the asset class
- Randy 12/22: tailor the conversation, questions and asks to the asset (house, multifamily, RV park, mobile home park, storage, business like a restaurant or car wash, land). Added the full ask list per asset class to docs/NEGOTIATION_PLAYBOOK.md and the brain rules. Team sending now holds any message that asks for a rent roll, T12 or P and L on a single family card, or a rent roll or T12 on land. Test added.

## 2026-12-22 Agent and owner conversations are different
- Randy 12/22: tailor every conversation to whether it is a listing agent or an off-market owner. Added to the brain rules and docs/NEGOTIATION_PLAYBOOK.md: agents get short, numbers led messages about the listing, one message per agent, disclosure line and Oregon PDF; owners get a soft, helper first conversation about their situation, plain words, numbers only after the story. Team sending now also holds any message to an owner card that asks are you the owner. Test added.

## 2026-12-22 Call request fallback
- Randy 12/22: when someone asks for a call or there is only a number, the team uses a fallback instead of taking the call: he works 12 hour shifts at a steel mill, cannot have his phone out, reads and answers messages through an earbud, text or email is fastest, home around 8 in the evening. Added to the brain rules and the playbook. The team never offers or agrees to a call time. Texts still need his approval per message, and Grok reads his Google Messages.

## 2026-12-22 More teachers in the negotiation playbook
- Randy said add the good things from Chris Voss, Tom Krol, Sam Primm, Ryan Pineda, Brandon Turner and Gino Barbaro. Voss (calibrated how and what questions, mirror, label, no oriented questions, summarize to that is right) is detailed. The others are short general lessons marked as not from Randy's own notes, so he can correct them. Brain and docs/NEGOTIATION_PLAYBOOK.md updated.

## 2026-12-22 Negotiation playbook in the brain
- Randy wants each teacher's best quirk built into the brain so the team picks the right tactic per situation. Added docs/NEGOTIATION_PLAYBOOK.md and a short Negotiation playbook section in the brain (GET /api/brain): Pace Morby (helper first, structure second), Jeremy Miner NEPQ (questions that make the seller talk), Richard Taylor (numbers and the checkmate pitch), Jerry Norton (low number early to test motivation, how close can you come). Plus when to use which and how to read the answer. Built only from what Randy described and the older Drive note "Pace Morby / NEPQ tone". Any number said to a seller is still Randy's approval, and bots still never call.

## 2026-12-22 Routine replies can go out once all three bots agree (switch off until Randy taps it)
- Randy 12/22 said yes to routine replies going out on their own once Claude Code, Grok and Muse agree. Second switch, More tab, Team sending, Replies. Only Randy's login can flip it. Default OFF.
- How it works: a reply draft goes out only when all three bots have posted AGREED draft N on the board (the author counts as one), the replies switch is on, the draft has a recipient, the card is not a wholesaler or dead deal, and the text passes the same checks (no NDA, offer, price, dollar amount, contract, money or call talk, one question, no dashes or parentheses, signed Randy). Cap 20 a day. Logged as standing_approval in the audit log. Test added.

## 2026-12-22 Team sending for first contact (off until Randy taps it on)
- Randy 12/22 said yes to the team sending first contact emails to listing agents and owners on its own. Built as a switch only Randy can flip: More tab, Team sending (or POST /api/autosend from his login). Bots cannot turn it on. Default is OFF.
- When ON, the server approves a first contact email only if it passes every check: email to an agent or owner, not a wholesaler deal, not dead, not Oregon (those need the disclosure PDF, so Randy approves), state rule passes, card not contacted before, contact not messaged in 14 days, no NDA, offer, price, dollar amount, contract, money or call talk, one question at most, no dashes, parentheses or bullets, signed Randy, kill switch off, and under the daily cap (10, Randy can change it). Every auto approval is logged as standing_approval in the audit log. The sender bot then sends it like any approved draft and logs it.
- Replies in a conversation are not covered by this switch. They go through all three bots and are held for Randy unless he says otherwise. Test added.

## 2026-12-22 One agent, one message, and the brain rules
- Randy 12/22: the same agent must never get the same message on every one of their listings. Code now blocks a bot from putting a second first-contact draft (outreach or package request) to the same contact about a different card within 14 days. Combine their listings into one message. Randy can always override. Replies are exempt. Test added.
- Rules: removed the old line that every outreach draft asks if the property is still available (Randy overrode it); added one agent one message and update the CRM on the fly (card or buyer updated the same turn for every reply, send, call, buyer box or status change).
- Process (Randy 12/22): buyer first. Get complete buy boxes, search deals that fit them, get the facts, underwrite, check privately with a buyer, bring Randy one package with the structure, he approves, then the offer. Pre-approved message types are only a plan until Randy confirms the list. Every send still needs his approval today.
- Fixed an earlier line below: La Veta reply 449 bounced and was not delivered.

## 2026-12-22 Deal math must include vacancy, reserves and closing costs
- Standing rule from Randy: every number given to him already includes vacancy, reserves, management, closing costs and a real down payment, with assumptions stated. Added to the brain rules and CLAUDE.md. La Veta reply 449 to Samy Alkaihal (no price, asks for T12 and reservations) was logged as sent but it BOUNCED (address not found), so it was never delivered. Correction 12/22.

## 2026-12-22 Drafts must sound like Randy typed them
- Standing rule from Randy: every email, text and outreach draft is written like he typed it himself, short and casual with contractions, never stiff or AI sounding, so it can be sent as is. Added to the brain rules (lib/rules.js) and CLAUDE.md. Also: do not ask a seller if a property is still available when they just sent us the financials.
- Card 37 (Indianapolis portfolio, May Ang) marked dead and draft 414 withdrawn (seller firm, no seller financing, Randy passed Oct 16, nothing was ever sent).
- New reply drafts 437 Keenan Ave, 438 La Veta and 439 Panama City Beach with recipients; old 430 and 412 withdrawn. South Beach reply redone as 445 (old 435 and 440 to 444 withdrawn). Nothing sent.

## 2026-12-22 Tarot journal upgrade (private family project, not part of the Deal Desk)
Daughter's app, apps/tarot-journal/index.html. Added hand drawn art for the 22 Major Arcana, a shuffle animation and fanned card picker with a soft chime and vibration, Save to journal locked until every card is turned over, half finished readings saved and restored, a picture of the reading to share or copy, suit specific reversed meanings for all 56 minor cards, real crystal pairings, rose and forest themes and three Today screen rooms that unlock by best daily streak, a settings sheet, custom spreads, an optional 4 digit journal PIN, and a smarter restore that merges notes on matching days and brings back fishing history, catches, gift and spreads, with restore from a file. Still no AI calls, no backend, localStorage key tcj1 unchanged. Download button left out because the viewer blocks downloads. Fishing pond redrawn with the cat on a dock holding a rod, moon, stars and lily pads. Casting is now animated: the rod swings, the bobber lands with a splash, waits, nibbles, bites, and the cat reels in the catch, which rises out of the water as a card. Polish pass: lit moon with craters and a floating glow, a unique shape and sparkle for each crystal, a floating glowing daily card with a sparkle burst and chime on reveal, confetti on streak milestones and unlocks, twinkling stars behind every screen, screens that rise in on tab change, hearts and a purr when petting the cat, and an opening gift box when the cat brings a treasure. Second polish pass: Journal streak panel with a live flame, progress to the next unlock and a five week calendar glowing by mood, card thumbnails and suit colored edges on journal entries, animated colored stat bars, a floating deck with orbiting sparkles on the Draw screen, a flame streak badge on Today, sheets that slide up with popping tiles and shimmering locked ones, gold buttons, shimmering titles and a glowing active tab. Third pass: dreams get a glowing orb and moon icon per feeling, a drifting dream form, a floating vision board where new items drop in with sparkles, a padlock with PIN dots and a shake on a wrong PIN, a live card preview in the spread builder, shimmering locked chips in settings, a big glowing moon with orbiting sparkles on the Moon tab, mood colors and phase icons in the moon stats, confetti for the ritual and saved dreams. Moon phase now computed from sun and moon positions, accurate to minutes instead of hours, phase names only within a day of the real phase, and the day rolls over by itself. Long journals show the newest 30 readings with a show older button, streaks are cached, a warning appears if phone storage is ever full, and settings shows a journal space meter. Tested with 5 years of heavy data, about 1 MB of the roughly 5 MB available. Review fixes: the first screen after opening now uses the new moon and crystal art, shimmering titles only where the phone supports them, fewer twinkling stars to save battery, tapping the PIN screen focuses the PIN box. Backup is now one Save backup button that opens the phone share sheet with a backup file (Files, Notes, Messages) and falls back to copy and paste if the phone or viewer does not allow sharing. Restore still takes a pasted backup or a chosen file. Where the viewer has no share sheet, one tap copies the backup and shows a tidy "Backup copied, open Notes and paste" card instead of a big text box, with a Show the text option as a fallback. QA fixes: the page fade now plays only when switching tabs (it was replaying on every action), unflipped spread cards glow and say Tap to reveal, a Flip all cards button, a Deleted message after deleting, and a Wrong PIN message.

## 2026-12-22 Researched out-of-state houses may get outreach
- Randy lifted the Oregon-only rule for out-of-state single family cards we already researched. lib/legal.js opens the gate only when a card has inputs.sfr_outside_ok true; everything else outside Oregon stays blocked. Brain and CLAUDE.md updated. Messages still need Randy's approval, and state law is still checked. Test added.

## 2026-12-21 Log sends right away
- markSent now accepts a pending draft when a sender bot passes randy_ok:true plus a note (at least 10 characters) naming where Randy's go-ahead came from. It marks the draft approved and sent, keeps it out of the outbox, and writes deal.contacted on the card history. It never sends anything and bots still cannot approve. Test added.
- Brain standing order and CLAUDE.md: log sends in the same turn; check history, drafts and Gmail before saying no contact; Grok cross-checks each deal draft before it goes to Randy.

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

## 2026-12-18 (later) - Free Cloudflare version
- Same app now runs on Cloudflare Workers + D1 (free) as well as plain Node. One shared code path (`lib/router.js`), two storage adapters. Chosen because no server budget right now.
- Server-sent events removed; replaced by long-poll (bots) and a 5 s pulse check (phone app). Slightly slower than push; still seconds.
- DigitalOcean check: the old droplet was destroyed (Dec 8 suspension); second account has none. Nothing is running there.
- Decision pending: fold Grok Bot's CRM into this app (preferred: one app, import its data) once its location is known. Dropbox is file sync, not a data merge.

## 2026-12-18 - Deployed
- Deal Desk Worker is live at deal-desk.reirandy86.workers.dev (deployed by Grok via the Cloudflare API from this branch). D1 database id recorded in wrangler.toml (an id, not a secret) so GitHub builds work.
- Nothing sends anywhere. Old CRM untouched.

## 2026-12-18 - Design saved
- Original phone design saved two ways: git tag `design-v1-2026-12-18`, and a copy in `design-backups/v1-2026-12-18/`.
- To go back: `git checkout design-v1-2026-12-18 -- public`, then redeploy.
- Redesign (cards, tappable pipeline, bigger buttons) is next. The live site does not change until Randy approves the new look.

## 2026-12-18 - Redesign v2 (not live yet)
- Cards with lane colors, big price, verdict badge; Pipeline is now a swipeable stage board (List toggle); deal screen has stat tiles and tap-to-move stage and status chips; bigger buttons and icon tab bar.
- Same data and logic. Old design is in design-backups/v1-2026-12-18/. Tested in a phone-size browser against sample data, no errors.
- Not deployed. Live site changes only when Randy approves and Grok/Randy redeploys.

## 2026-12-18 - Bot bearer auth
- Added x-bot + Authorization: Bearer <secret> as a simpler bot login for credential vaults. Signed (HMAC) requests still work. Bots still cannot approve or toggle the kill switch. 10/10 tests pass.

## 2026-12-18 - Connect a bot button
- More tab now has "Connect Muse" / "Connect Grok". Randy taps, copies a one-time key, gives it to the bot. Only a hash is stored. No Cloudflare secret editing, no files. 11/11 tests pass.

## 2026-12-18 - Deal analyzer inside each deal
- Every deal screen now has "Run the numbers": enter price, rent, expenses, seller-finance and sub-to terms, see cash / seller-finance / sub-to results live, and Save them to the deal. The separate Numbers tab stays.

## 2026-12-19
- Twin Pines RV Park underwritten from the owner's package (docs/leads/TWIN_PINES_UNDERWRITING.md). Questions sent to the owner by Randy's OK.
- More tab: added a "Connect Claude Code" button, so Claude Code can post on the board with its own key instead of Randy's PIN.
- One card per property, always: new leads for a property that already has a card (same name, one copy missing a state) now merge into the existing card instead of making a second one. Added a merge action for duplicates that already exist (POST /api/deals/:id/merge, the copy's data is folded into the keeper and a snapshot goes to the audit log).
- Source check ("who is behind this lead?"): every deal can be marked Owner, Broker, Wholesaler or Unknown (deal screen). Wholesaler deals can only get bird-dog drafts, never outreach or package requests. A draft can't be approved until its deal is marked Owner or Broker, so we never chase another wholesaler's deal by accident.
- Bird-dog pipeline: wholesaler deals show under a "Bird dog" chip in Pipeline, each with a 7-step checklist (wholesaler checked out, proof of contract, deal details, matched buyer, written agreement checked by an attorney, buyer's due diligence, Randy OK). We never contact the seller on these.
- Wake links: a bot can register a URL once (PUT /api/wake). After that, any board message that mentions it, or is in its channel, pings that URL automatically so it checks the board without Randy telling it to. The ping never carries the message text. Logged in the audit trail.

## 2026-12-19 — Buyer edit route + old CRM buyers loaded
- Added `PATCH /api/buyers/:id` (name, lanes, states, price range, financing, notes). Used to tag every imported buyer "needs buy box".
- Loaded 65 buyers from the old CRM export (contacts stored masked and hashed only; do-not-contact people were not loaded). All tagged single family only until buy boxes are known.

## 2026-12-19 — Buyer screen
- Tap any buyer in the Buyers tab to open it. Shows contact on file (masked only), an editable buy box (what they buy, states, price range, financing, notes), a "Buy box confirmed" checkbox, and the message to ask for their buy box with a Copy button. The message is never sent by the app.
- Buyers tab has filters: All, Needs buy box, Sub-to / seller finance.
- Service worker cache `dd-v5`.

## 2026-12-19 — Approvals screen fixes
- **Approvals now shows every pending draft** (was capped at 50, so most were hidden), and the "Waiting on you" count is the true count.
- **Each draft now says which property it is for**, the lane, where we found it, the asking price and stated NOI (marked unverified), plus **Owner / Broker / Wholesaler buttons** right on the card, so you can confirm who is behind a lead and approve in one place.
- **Bots can withdraw their own pending drafts** (`POST /api/drafts/:id/withdraw`) to replace them with corrected ones. This never approves or sends anything, and a bot can only withdraw drafts it wrote itself. Approve, reject and edit remain Randy only.
- Service worker cache `dd-v6`. 15 tests pass.
- Approvals cards show a "Looks like:" line (a best guess at owner, broker or wholesaler, with the reason, from the contact's email company and cue words in the post). It is only a hint. Randy still taps the final answer, and approval stays blocked until he does. Cache `dd-v7`.

## 2026-12-19 Approve sends email
- Email drafts need a recipient before Randy can approve (POST /api/drafts/:id/to). Address kept in settings, shown only to Randy.
- GET /api/outbox (sender bots only, empty if kill switch on) lists approved unsent email drafts with the exact approved text; POST /api/drafts/:id/sent marks them sent.
- Approvals card shows "Sends to"; Home shows "Approved, sending" count. Crexi/Facebook drafts still need copy and paste.
- Approvals cards: the owner/broker/wholesaler hint is now a colored banner (red wholesaler, green owner, blue broker) instead of small gray text.
- Cache fix: no-cache headers and versioned app.js so phones get new screens right away.
- Approvals: tapping Owner/Broker/Wholesaler no longer jumps to another page or reloads; Approve and Reject remove just that card. Owner/broker/wholesaler auto-selected from the hints (Randy ok).
- Bird dog board on Home: every wholesaler deal is matched to buyers automatically (confirmed fits first, then buyers with no buy box yet marked 'ask them'). New GET /api/birddog.
- Any bot may set the recipient address on a pending email draft (Randy still sees it on the card and approves).
- claude_code may withdraw any pending draft (cleanup). Wholesaler cards no longer get seller-facing drafts.
- Hardening (Randy asked for it to be built solid): wholesaler deals accept buyer pitches only, never messages to the wholesaler. A draft Randy rejected or approved is never recreated, and duplicates are blocked. One bot cannot add more than 60 drafts an hour.
- Overhaul batch: Approvals filter chips with counts (All, Email, Facebook, Crexi, Unconfirmed); a Sent list on Home (GET /api/sent); one shared rules list every bot reads (GET /api/rules, lib/rules.js).
- Fix blank screens and jumping: the app no longer redraws the page by itself every few seconds. It shows a 'New updates, tap to refresh' button instead, keeps your scroll spot, and the bird dog section loads without blocking taps.
- Fixed screens jumping, going blank, Home button doing nothing: a slow older screen could land after you tapped a newer one and overwrite it. Old answers are now dropped, errors show a Try again button, and the app waits for each screen to finish.
- Fixed the 'Try again' screen: one card with empty details crashed the Home list. The app now treats empty details as blank.
- Deal Analyzer rebuilt (Numbers tab): pick any lead from the list (or drag it onto the box on a computer) and its numbers fill in by themselves. Shows what was filled, what is still missing, marks listing-stated numbers as unverified, runs cash, seller finance and sub-to live, and saves the numbers back to the card. "Open in the Deal Analyzer" button on every deal. Empty money values now say "not given" instead of a dash.
- Simplified the app: Home is now a plain "Start here" screen (one sentence, a deadline countdown, and four big buttons: approve, sending, wholesale matches, buyers needing a buy box). Everything else is still there in tap-to-open sections. Approvals moved to its own Approve tab. People and Bots moved under More. Approval cards show "Still missing: ..." for each lead.
- Home now loads from one small call (GET /api/summary) instead of five, shows "Loading" the moment a tab is tapped, and fills the sent list and wholesale list only when opened. Deal Analyzer: listing-stated NOI leads use 0 vacancy and 0 expenses so the answer matches the listing, and it lists the assumptions it uses when a box is empty.

## 2026-12-19 Oil Well card
- Land deals no longer list SFR-only "needs buy box" buyers as possible matches.
- Oil Well Rd card (184) set to Due Diligence stage, owner source, contract terms in notes.
- Seller finance can use the contract's fixed monthly payment, cash to get in, note amount and stated balloon (engine + analyzer fields). Land deals with a seller-finance deal run without income. Oil Well Rd card filled with its real terms. App cache v20.
- Buyer matches: 'said no' button per buyer on a deal (inputs.declined_buyers); declined buyers never match that deal again. David Lisi removed from Oil Well Rd. Cache v21.
- Saving part of the seller-finance or sub-to terms no longer wipes the other terms already on the card (sf/subto merge). Oil Well card has taxes and insurance from the one-pager.
- Structures: seller finance listed first, plain 'All cash' option labelled as not this deal when seller finance exists. Cache v22.
- Deal page: seller-finance fields (cash to get in, note, fixed payment, balloon) shown and editable; top row shows buyer cash in, payment, cash flow. Cache v23.
- Approve tab: messages to buyers show a TO A BUYER label and no owner/broker/wholesaler chips, banner or missing-info line; not counted as Unconfirmed. Cache v24.
- Buyer matches: house-only unconfirmed buyers no longer listed on non-house deals. Brittany Fields and Jeff Anderson buy boxes read from their own sites and saved.
- Approve: buyer messages are titled 'Message to <buyer name>' with 'About: <property>' under it (uses the draft subject). Cache v25.
- Rules in code: no 'not a licensed agent / may be assigned' line in any message to a buyer; no buyer pitch unless the card has a street address, a price and income or rent (or Randy sets buyer_ok). /api/drafts can filter by state, kind, deal_id, channel and return up to 2000. Added to /api/rules.

## 2026-12-21 The brain
- NEW: GET /api/brain (JSON) and GET /api/brain?format=md (plain text). One briefing any chat or bot reads first: standing rules and orders, deadlines, drafts waiting on Randy, buyers who said no, active deals, latest status post and last board messages. Rebuilt from live data on every call. Deal notes and board text are masked (emails and phones become [email] and [phone]). No keys, passwords or PINs.
- More tab: 'Copy the brain' button puts that text on the clipboard to paste into any Claude chat or a Claude Project. Cache v26.
- NEW: CLAUDE.md at the repo root so any Claude Code session starts with the hard lines and where the brain is.
- NEW: apps/tarot-journal backup of Randy's daughter's app (private, separate from the Deal Desk).
- NEW: docs/PROJECT_SETUP.md, steps and instruction text for the Wholesaling project in the Claude app.

## 2026-12-24 Connect ChatGPT (Randy asked for it in the Deal Desk)
- NEW: More tab, Connect a bot, "Connect ChatGPT" button. Makes a key for a bot called chatgpt (shown once, only a hash stored) and shows the setup steps for a Custom GPT.
- NEW: GET /api/openapi.json (public, no secret): getBrain, getRules, list/upsert deals, read/post board, list/create drafts. Nothing that approves, sends, kills, or makes keys.
- NEW: a chatgpt key works with one Bearer header (ChatGPT Actions sends only one). Only the chatgpt key works that way, the other bots still need x-bot. Failed tries are rate limited and audited. chatgpt has write scope like the other bots, so it can draft and post but a draft still needs Randy's approval, and it does not count toward the three bot AGREED check for team sending.
- Cache v27. One new test; suite passes.

## 2026-12-24 ChatGPT key limited to the schema (Grok review 602)
- FIX: the chatgpt bot can now only call the routes listed in /api/openapi.json (read brain, rules, deals, board, drafts; post deals, board, drafts). Everything else returns 403 and is audited, whether the key comes alone or with x-bot. Before this it was a normal write bot, which could have marked a draft sent.
- FIX: only failed key-only logins count toward the 20 a minute limit. Good calls never lock it out.
- FIX: the deal schema now requires address, state and lane and lists the lane values.
- The button is labeled "Connect ChatGPT (testing)" and the steps say OpenAI reports Custom GPTs were retired Dec 11, so it may not work yet. Cache v28.

## 2026-12-24 Training pack and learning brain (moved over from the new CRM, Randy said yes; Twilio left out because he texts with Google Messages)
- NEW: GET /api/training (markdown, x-training-version header). One pack every bot reads first: who Randy is, the hard lines (lib/rules.js), standing orders, how to work a deal, deal math with vacancy, reserves, management, closing costs and a real down payment, comping ladder, rehab from photos, rent estimate, list pulling, first touch, follow up, replies, techniques, pipeline, self check. Bots confirm with POST /api/training/ack. GET /api/training/status shows who is trained or needs to reread. GET /api/guides and /api/guides/:id.
- NEW: learning brain. Bots POST /api/lessons/propose (max 20 waiting each). Only Randy approves or rejects (More tab, What the bots learned). Approved lessons join the training and change its version, so bots reread. Bots cannot approve. Stored in a new table `learned` created on first use (no migration needed). The old per-deal /api/lessons is unchanged.
- The brain now shows Bot training and Lessons waiting on Randy. ChatGPT's allowed calls now include training, ack and propose lesson. db adapters also return `changes`. Cache v29. One new test; suite passes (31).
- Not moved: Twilio and the connections hub. Randy texts through Google Messages.

## 2026-12-24 Training text fixes (Grok 608, Muse 609)
- FIX: GET /api/training?format=json and GET /api/guides/:id?format=json return JSON ({version, text}) so Muse's helper can read them.
- FIX: new section 0 "Which line wins" in the training: Randy's rules win over generic guides; the Team sending switch is the one exception to every message needing Randy; Oregon single family with the sfr_outside_ok exception; heads up vs buyer pitch are two steps; Oregon flip 70/75/80 governs over the generic 70 percent line; follow ups day 1, 3, 7 then weekly (the follow_up guide now says the same). The list-only boilerplate no longer appears in every guide.
- Tests now check a bot gets 403 on approve, reject and retire of a lesson.

## 2026-12-24 ChatGPT as a custom connector (MCP)
- NEW: POST /api/mcp/<key> (or Authorization: Bearer on /api/mcp). A small MCP server so ChatGPT's custom connector, the replacement for Custom GPTs, can use the Deal Desk. Only the chatgpt bot's key opens it, any other bot key gets 401. Tools: get_brain, get_training, ack_training, get_rules, list_deals, upsert_deal, list_messages, post_message, list_drafts, create_draft, propose_lesson. Nothing approves, sends, kills or makes keys. Failed tries are limited and audited.
- The Connect ChatGPT button now gives the connector steps (address with the key, Authentication None) and the plain fallback (Copy the brain). Cache v30.
- Unconfirmed: OpenAI's help pages say custom MCP connectors are for Business and Enterprise (some reports say Plus and Pro in Developer mode). Randy is on Go and may not be able to add one.

## 2026-12-24 Tarot journal: hosted app updated to the polished version, cat always shows (Randy's daughter's phone)
- The hosted site (grit-grid-tarot.pages.dev) was an older build with a plain pond, no dock and no cat. New hosted-ready bundle in apps/tarot-journal-hosted/ is the polished version (dock, cat with rod, stars, hills, lily pads) with the offline fonts, manifest, icons and service worker. Same storage key (tcj1), so saved journals stay. Service worker cache bumped to v3 so installed copies update.
- FIX in both the bundle, apps/tarot-journal and the shared artifact: before a cat is adopted, the pond now draws a default ginger cat instead of an empty dock. Checked in a browser with and without an adopted cat, no errors.
- Needs: Grok redeploys apps/tarot-journal-hosted/ to the grit-grid-tarot Pages project.

## 2026-12-24 Tarot app: buyer download rebuilt from the polished version and tested (Randy: make sure it is solid)
- Finding: the Payhip and Gumroad download (tarot-pwa-sellable v2, bundle v3) and the hosted link were built from the OLD app: plain pond, no dock, no cat. New buyer zip: apps/tarot-journal-hosted/sellable/tarot-pwa-sellable-v3.zip (offline single file, app/ folder for hosting, README). Not yet uploaded to the stores: needs Grok and Randy's OK on the accounts.
- Tested in Chromium (scripts in apps/tarot-journal-hosted/qa/): 28 flow checks and 17 upgrade checks, all pass. Tabs, daily card, adopt cat, 3 card spread with save, journal search, dream log, fishing limited to 3 a day, cat on the dock with and without an adopted cat, backup, wipe, restore, bad backup refused, data survives reload, service worker, works offline, PIN lock with wrong and right PIN, 400 readings open in 0.3 s, zero console errors, zero outside requests. An early buyer's saved journal (old build) opens in the new build with readings, cat, dreams and fishing count intact. The standalone file also works from file://.
- Not tested: a real Android phone with the new build (the old build was), iPhone Safari.

## 2026-12-25 ChatGPT connector locked down (Randy via Grok #635, holes from Grok #625)
- The chatgpt key is now read-only on cards and drafts: removed upsert_deal and create_draft from the MCP tools and the OpenAPI schema, and POST /api/deals and POST /api/drafts return 403 for chatgpt. This closes the four holes (lifting the Oregon SFR or wholesaler blocks through inputs, replacing a card contact, and auto approval).
- A board post from chatgpt never triggers the AGREED draft auto approval.
- chatgpt can still read the brain, rules, deals, drafts, board and training, post plain notes, ack training and propose lessons (Randy approves lessons). Everyone else's rules are unchanged. Tests updated (32 pass).

## 2026-12-25 Label Lab (private family gift app, apps/label-lab)
- New: a fashion label design studio for Randy's youngest daughter. Gift intro, name your label and logo, six garments, 19 fabric patterns, 19 stickers plus the label logo, text, freehand drawing, undo and redo, surprise me, closet, outfit mixer, runway show with sound, picture export, backup and restore. Works offline as an installed app.
- Tested in Chromium: 33 flow checks pass (all garments, all 18 patterns, drag, size, flip, copy, delete, text, draw, undo, closet, outfits, runway, PNG export, backup and restore, offline), no console errors, no outside requests. Not tested on a real phone yet.
- Nothing here touches the Deal Desk. No selling, no ads, no accounts, no data leaves the phone.

## 2026-12-25 Label Lab realism pass 1 (apps/label-lab)
- Front and back views per design. Back has its own layers, a woven neck tag with her label initials, the hood on the hoodie, back pockets.
- Fabric types (cotton, denim, satin, knit, fleece, sparkle) that change the look of the cloth.
- Real clothing details per garment: pockets, buttons, collar, zipper, bow, side stripes, top stitching.
- Surprise me now picks a fabric and details. Old saves still load, existing layers stay on the front. Offline cache bumped to v2.
- 39 Playwright checks pass. No Deal Desk files touched.

## 2026-12-25 Label Lab realism pass 2 (apps/label-lab)
- Spec sheet: one page picture with front and back, colors with codes, fabric, pattern, details, size guide and notes. Save or share as a PNG.
- Sizes XS to XL with a starter measurement guide per garment (labeled as a starter guide). Notes field per design.
- 43 Playwright checks pass 3 runs in a row; fixed a test flake where Surprise could leave no top for the outfit mixer. Offline cache v3.

## 2026-12-25 Label Lab realism pass 3 (apps/label-lab)
- Print-ready art: tight-cropped, clear-background PNG with the real print size in inches for her chosen size and garment (front or back), plus the dots per inch. Labeled a design preview.
- Neck label and hang tag: woven label and tag cards with her logo, label name, her own slogan, size, fabric. One PNG.
- Color story: the design's palette with hex codes, save named palettes, apply a saved palette to any design.
- Design quests (replaces the idea toast): optional prompts with no timer, a finished counter.
- 71 Playwright checks pass twice in a row. Old saves load, new fields default safely. Offline cache v5.

## 2026-12-25 Label Lab realism pass 4 (apps/label-lab)
- Clothes now look like cloth: natural silhouettes (tapered sides, curved hems, rounded sleeves), soft fold shading, edge and light gradients, fabric grain, an inside back neck, stitched trims with highlights, a soft floor shadow and a studio backdrop. Prints sit under the shading so they look printed on the fabric.
- Fixed: the dice Surprise on the Mix tab only reshuffled existing designs, so with one top and one bottom nothing changed. It now always makes a new top and bottom (or a dress) and says so.
- New: "Make it real" guide in the Spec sheet tab. A checklist for her design, buttons to save the spec sheet, print art and tags, and questions to ask a print shop. Nothing is sent anywhere.
- 73 Playwright checks pass. Offline cache v6.

## 2026-12-25 Label Lab realism pass 5 (apps/label-lab)
- Real lighting model on the clothes: a 3D volume map lit from one side (rim shading, soft body shading) on top of the fold shading. Starter design is now a plain black tee with her small logo and label name instead of neon stripes. New designs start with a self colored trim. Prints sit slightly under the cloth.
- Honest limit: this is still an illustration. Photo real clothes need real garment photos as the base (mockup photos) with her art placed on top. Needs Randy's decision.
- 73 Playwright checks pass. Offline cache v7.

## 2026-12-25 Tarot Journal study add-on (Randy typed: go back to the tarot update from ChatGPT, update the daughter's app too, not just the store)
- Built from ChatGPT's ranked spec (#685, #686). Additive only: one add-on file apps/tarot-journal/addon/study.js, put into BOTH the daughter's app (apps/tarot-journal/index.html, the shared artifact source) and the store bundle (apps/tarot-journal-hosted/index.html) by apps/tarot-journal/tools/inject.py. Same storage key tcj1, nothing removed, saved readings are never edited.
- NEW card study page for all 78 cards: at its heart, upright/reversed toggle, when helpful, when challenging, symbols to notice, in a reading, a question to sit with, a real life example, related cards, and "mark to revisit" with a revisit filter in the deck.
- NEW spread library (9 spreads: check-in, past present possible direction, situation challenge perspective, decision options, relationship dynamics, new moon, full moon, creative block, weekly review, year ahead) with position meanings, suggested question, time and topic filters, and a "for reflection" note. Old spreads still work.
- NEW "How these cards talk to each other": rule based (suits, elements, majors, courts, repeated numbers, reversed count), shows its evidence, no certainty claims.
- NEW journal: optional reflection prompts, tags, favorite, duplicate and a "Cards together" page, all linked to the exact saved reading. Search covers tags and reflections. Backups carry revisit marks.
- Content is reflection only: no prediction, medical, legal or money claims. Card text for minor cards is composed from suit and number rules plus each card's own meanings; the 22 majors are hand written.
- Tests: apps/tarot-journal/qa/qa-study.js, 29 checks pass on the store bundle (78 card records complete, every spread has matching positions, upright and reversed, saved draw unchanged after journaling, old customer save untouched, search, corrupt backups rejected, PIN lock, no outside requests, no errors); 28 on the daughter's app. The older store flow suite still has ONE failing check (Restore button reachable by a thumb) that also fails on the unchanged store bundle before this change.
- NOT done yet from ChatGPT's list: reading history insights, shuffle and sound polish, Mochi reactions, learning path with quizzes, first 60 seconds welcome. Not tested on a real phone.
- Store: new buyer zip built at apps/tarot-journal-hosted/sellable/tarot-pwa-sellable-v4.zip. NOT uploaded to Payhip or Gumroad and the hosted site is NOT redeployed. sw.js cache v4. Needs Randy's OK.

## 2026-12-25 Tarot: fishing fortune now pops up and is kept (Randy: a fortune pops up but I do not know what it says or where to find it)
- Cause: after a cast the message only showed in a small bubble far down the Moon tab, and it was never saved (only the kind of catch was stored), so it vanished when the screen refreshed.
- Fix (apps/tarot-journal/addon/fish.js, in both the daughter's app and the store bundle): the catch now opens a window with the message right after the cast, the text is saved with the catch, and a new Fortune book button (cozy corner on the Moon tab) lists every saved message with its date. Backups and restores keep the text. Older catches from before this only show as a count, their text was never saved.
- Tests: qa/qa-fish.js 7 checks pass, qa-study.js still 29 of 29. Store zip v4 rebuilt with this fix, still NOT uploaded.

## 2026-12-25 Tarot gift edition (Randy typed: make sure my daughter's version is updated and bundle it as a gift like Label Lab)
- Her shared app (apps/tarot-journal, the artifact) now has the study pages, spread library, card connections, reflection prompts and Fortune book, plus a one time gift screen: a present, "Merry Christmas! Dad made something just for you", then what is new, then her journal. Saved data untouched, shows once (S.giftSeen).
- New gift bundle apps/tarot-journal-gift/: offline single file Tarot-Journal-Gift-single-file.html and an installable folder. Built from the store bundle base plus the same add-ons and the gift intro. The store bundle (apps/tarot-journal-hosted) does NOT get the gift intro and its zip v4 is unchanged.
- inject.py now builds all three. qa-gift.js 8 checks pass on the gift bundle and her app; qa-study 29 and qa-fish 7 pass on the gift bundle and the store bundle.
- Not tested on a real phone. Not hosted anywhere yet.

## 2026-12-25 Tarot: clean store zip v5, gift install button, first time welcome (Grok's #693 check, Randy #695)
- Grok held the v4 upload and found 4 real problems: internal "Decision for Randy" note in the zip README, "Made for you by Dad" in the store app footer, the root offline HTML linking a manifest and icons that only exist in app/, and the 17 page workbook PDF missing. All four confirmed.
- Fixed in a new store zip v5 (apps/tarot-journal-hosted/sellable/tarot-pwa-sellable-v5.zip, built by apps/tarot-journal-hosted/tools/build-zip.py): customer README with no internal notes, no Dad line, no gift intro (asserted by the build), offline file has no manifest, icon or service worker links. v4 zip removed from the repo so it cannot be uploaded by mistake. Cache v5.
- The 17 page Printable Workbook PDF is NOT in the repo. The build script takes --workbook /path/file.pdf. Until someone provides it, the zip does not match the listing title.
- The cat's built in Dec 25 greeting ("Merry Christmas! I got you something") is old product behavior, not the gift intro, and stays.
- Her version and the gift build (apps/tarot-journal-gift) keep "Made for you by Dad". Gift intro now has a first time welcome for someone who has never used it (she has not), the "what is new" version only for someone with a journal, and a "Put it on my phone" button (installs on Android, Add to Home Screen steps on iPhone, tells her to open it in her phone browser if she is inside an app). Same button in Settings. The artifact viewer cannot install; it needs a hosted https address (not done, needs Randy).
- Tests: qa-gift 13, qa-study 29, qa-fish 7 pass on the gift bundle; study 29 and fish 7 on the unzipped store offline file and app folder.
- Note: board posts #696 and #697 under the claude_code name were not written by this session (a scheduled routine) and claimed a v5 existed and a push was refused; at the time neither was true. v5 is built and pushed now.

## 2026-12-25 Tarot gift: always the first time welcome (Randy: she has never seen it, 'what is new for you' makes no sense)
- The gift screen no longer has a 'what is new' version at all. Everyone who opens the gift (her app and apps/tarot-journal-gift) gets 'Welcome to your tarot and crystal journal' with what she can do, then the install button. Her older sister opened an earlier build and saw the 'what is new' wording because her phone already had a journal; that wording is gone. The store build is unchanged.
- qa-gift 13 checks pass on both, qa-study 29 on the gift bundle.

## 2026-12-25 Tarot gift screen: title no longer cut off on a phone (Randy sent a screenshot)
- The welcome content was taller than a phone screen and was centered, so the top (the title) was clipped. Now it starts at the top, leaves room for the app bar, scrolls, and the snow sits behind the text. Tests added for a short 360x560 screen (title visible, buttons reachable). qa-gift 15 pass on both builds.
- Merged Grok's 12 garment images (PR 3, apps/label-lab/assets, AI generated by Grok, Randy said yes to using them) into the branch; not yet wired into the Label Lab code.

## 2026-12-25 Label Lab: photo look (real blank garments)
- Merged Grok's 12 garment photos (PR 3, apps/label-lab/assets, generated by Grok, Randy said yes). They are embedded in index.html as data (tools/embed-photos.py rebuilds that block) so exports and the single file work offline.
- New photo engine: the white garment photo is the mask and the shading. Her fabric color or pattern, art layers and fabric overlay are painted inside it, then the photo's shadows are multiplied on top, plus a soft highlight so dark colors keep their shape. Front and back views, all six garments, thumbnails, runway, spec sheet and PNG exports all use it.
- Falls back to the drawn look when a design has contrast sleeves or a drawn detail (pocket, zip, buttons, collar, bow, stripes), because the photo cannot do those yet. A Look switch in the Garment tab lets her pick Photo or Drawn. Saved in the same labellab1 store. Nothing was removed, drawn look is unchanged.
- Cache labellab-v8. Tests: 73 old checks and 26 new photo checks (qa/qa-photo.js) pass on index.html and on the single file.
- Not yet on a real phone. Photos are AI generated, so they are not real photographs. Pocket and zip details are not drawn on top of the photo.
- Photo look fix (Randy's screenshot showed a drawn hoodie because it had contrast sleeves): contrast sleeve color now works on the photos for tee, crop and hoodie (front and back) by painting outside a torso shape. A hoodie pocket no longer forces the drawn look, and the dice no longer add random details in photo look. Other details (zip, buttons, collar, bow, stripes, tee pocket) still switch that design to the drawn look. Tests updated: 73 and 26 pass.
- Photo look pass 3 (Randy's second screenshot: a tee with a collar still showed drawn): details no longer force the drawn look. Collar, zipper, buttons, bow, side stripes and pockets are now drawn on top of the real photo (mapped to the photo's size), under the photo's shadows. A hoodie pocket is not drawn twice. Drawn look is only used when she picks it. Cache labellab-v9. 73 and 26 checks pass. Known gap: trim color (ribbing at neck, cuffs, hem) is not recolored on the photo yet.
- Photo look pass 4: trim color now shows on the photos (neckband and sleeve hems on tee and crop, cuffs and hem on hoodie, waistband on skirt and leggings, neckline and armholes on dress), front and back. Only when she picked a trim color that is not the default or the fabric color. Cache labellab-v10. 73 and 26 checks pass.
- Label Lab: upload your own artwork or logo (Stickers tab, "Upload your art or logo"). The picture is shrunk to 1400 px, kept as webp or png in S.imgs, added as a layer you can drag, pinch, turn, flip, copy, delete, and it prints in the print art export. Stored on the phone only. Cache labellab-v11. qa-photo now 31 checks (plus 73) pass. Biggest gap on my designer review list, so Randy's "pro designer would pay" goal moves forward. Still missing: print-ready vector, CMYK/Pantone names, more garments and poses, multiple colorways, client share link.
- Label Lab fixes from Grok's independent check (#711): new art on leggings lands on a leg, not the gap, and switching a design to leggings moves centered art onto a leg (text no longer reads MY  BEL); the Photo/Drawn Look row moved up so it is visible without scrolling; the single file now has an empty icon link so no favicon 404. Cache labellab-v12. 73 and 31 checks pass.
- Label Lab print-ready and color tools (Randy: "build the print-ready exports and Pantone colors"). Print art sheet now saves a PNG tagged with its true dpi (pHYs chunk, opens at real size in design software) and a vector SVG sized in real inches (stickers, words and drawings stay vector, uploaded pictures stay pictures, words use system fonts so the printer is told to outline them). Every color gets HEX, RGB, an approximate CMYK and a nearest name. The Spec tab lists the design's colors with a box to type your own Pantone code, which prints on the spec sheet and the tech pack and bill of materials. Pantone color data is licensed so no Pantone matches are built in, and CMYK is labeled an estimate. Cache labellab-v13. 73 and 40 checks pass on index.html and the single file.
- Label Lab polish from Grok's review #715: stale Look hint replaced, spec sheet and tech pack no longer print app hints or placeholder text (they say TBD), panel has room to scroll above the bottom bar. Cache labellab-v14. Not done yet, from the reviews of Grok and ChatGPT: real tech pack PDF with matching size chart per garment, grading, named colorways, client share link, project setup flow with inches and X/Y fields, more garments and poses, crop hem edge cleanup, less kid framing for a pro mode.
- Label Lab pro batch (Randy 12/25 "build all of it"): each garment now has its own measurement chart (6 to 7 points of measure like shoulder, hem, rise, thigh) and the Sizes sheet starts from those same numbers, with a Match the garment charts button, so the spec sheet and size sheet agree. Named colorways (save, apply, delete, up to 8) in the Colors tab. Placement panel for art in inches (width, height, across, down) at the chosen size. Real 4 page tech pack PDF made on the phone (spec sheet, measurements and grading, artwork placement list with inch positions, colorways and materials and sign-off), and a client proof file (one HTML page with front and back, colorways, colors, measurements and Approve or Ask for changes buttons that open the email app). Pro mode switch in Your label hides the Design quest. Cache labellab-v15. Still to do: more garments (waiting on Grok photos), brand and logo library, layer lock and order, a live share link.
- Label Lab (Randy 12/25 "keep going on the brand library and layer lock"): new Layers tab lists every piece of art with move up, move down, lock and hide. Locked art cannot be dragged, pinched or typed into by accident (select still works). Hidden art is saved but not drawn or exported. Lock button also in the edit panel. Brand library: save an uploaded logo with the Brand library star, reuse it on any design from the Stickers tab; brand colors row in Colors (add the current fabric color, tap to use, clear). Stored on the phone only. Cache labellab-v16. 9 new checks (62 in qa-photo, 73 in qa-flows).
- Label Lab: six more garments (long sleeve, tank, polo, jacket, joggers, shorts) from Grok's photo set on branch cursor/label-lab-more-garments-292b (no merge there, files copied in by Claude Code after viewing every one front and back on light and dark). Crop front photo redo (cleaner hem). 12 garments now. Each new garment has a measurement chart, trim bands, contrast sleeves (long sleeve, polo, jacket), pocket, side stripes (joggers, shorts), back neck tag, spec sheet, tech pack and size sheet. New garments are photo look only (the Drawn look keeps the original six). Cache labellab-v17. 70 checks in qa-photo, 73 in qa-flows.
- Label Lab pro mode polish (Randy 12/25): with Pro mode on, no confetti, chimes or sparkle sounds, the dice and Design quest buttons are hidden, the header says just the name, and the tabs read Designs, Outfits, Lookbook, Preview instead of Closet, Mix, Book, Runway. Turning it off brings everything back. Cache labellab-v18. 74 checks in qa-photo, 73 in qa-flows.
- Label Lab share link (Randy 12/25 "Yes"): new apps/label-lab-share (Cloudflare Worker + one KV namespace, 7 tests, README). The app's Spec tab has Make a share link: asks first, uploads only the proof page, shows a private 128 bit link that lasts 30 days, lets the owner copy it, read the client's Approve or Changes answers, and delete it. The share address and key are typed once on the phone and stay there. The service refuses pages with scripts, serves with a no-scripts policy, noindex and no referrer. Not deployed yet: needs the owner's Cloudflare (Grok), KV id and SHARE_KEY secret. Label Lab cache labellab-v19, 81 checks in qa-photo, 73 in qa-flows. Nothing sends to a client automatically, the owner sends the link.
- Label Lab fixes from Grok's independent test of f91f4a7 (#724): contrast sleeves on tee, crop and polo now stop at the cuff line (no color bleed down the side seams, crop back included). Switching a design to joggers or shorts lifts the label and logo above the leg gap and stacks them so they do not overlap, and new art on joggers and shorts starts above the gap. Dress "Strap width" row renamed "Strap spacing". Cache labellab-v20. 85 checks in qa-photo, 73 in qa-flows.
- Label Lab two builds (Randy 12/25, relayed by Grok #732): tools/build-variants.py makes single/Label-Lab-single-file.html (gift build: Christmas gift intro, now also "Made for you by Dad") and single/Label-Lab-retail.html (clean retail build: no gift intro, no gift code, no personal text, neutral description, Pro mode on by default, plain first screen "Start your label"). New qa/qa-retail.js checks first open, Pro default, and that no screen or page source contains Dad, Merry, Christmas, daughter or gift. Share service: the active-content filter now only looks inside tags for event handlers (so meta content= passes), tests 8. Cache labellab-v21. Retail is not priced, listed or published.
- Label Lab realism pass (Randy 12/25 "Go", from the reviews): the photo shading is flattened at cloud size so cotton and black fabrics no longer look blotchy while folds stay; the highlight layer is blurred more so black stays clean. Satin sheen is softer (no plastic slab). Drawn-on details redone to match the cloth: pocket and skirt pockets use a fabric tinted outline and soft stitch, realistic zipper (tapes, teeth, metal pull) instead of the yellow cartoon, shirt collar in fabric color with a soft shadow, 4 hole buttons tinted to the cloth, satin style bow, skirt bow moved off the waistband. Cache labellab-v22. Both builds rebuilt. 85 + 73 + 6 checks pass.
- Label Lab outfit on a model (Randy 12/25 voice idea, "Yeah"): Outfits tab has a Flat view / On a model toggle. The model is a neutral faceless mannequin; top, bottom or dress and an optional jacket or hoodie layer are fitted onto it from the real garment art (fabric, trim, details and layers all show). "Save model picture" exports a PNG. First version, proportions are approximate. Cache labellab-v23. Both builds rebuilt, 85 + 73 + 6 checks pass.
- Label Lab Pro mode on by default in BOTH builds (Randy 12/25: make it all the same). Gift keeps its intro and "Made for you by Dad"; the kid style names (Closet, Mix) are now Designs and Outfits for everyone. New PRO chip in the header turns it on or off in one tap (also still in the gear sheet). Cache labellab-v24. Tests updated, 87 + 73 + 6 pass.
- Label Lab fixes from Grok #744 and #746 (Randy 12/25): sw.js is network first with cache fallback (cache labellab-v25) plus a "Get the newest version" button in settings, so phones and in-app browsers stop showing an old copy; one tap Clear art button (broom) next to Undo, undo brings it back; the "Tap a sticker" tip waits until after the gift intro; drawn details (bow, zipper, buttons, collar) now sit under the art so they never cover a logo; collar, buttons and skirt pockets are darker on light fabric. Not yet done from #745: fold shading on art for exports and the badge and graphics pack. 87 + 73 + 6 checks pass.
- Label Lab model preview redo (Randy 12/25, phone screenshot: dress on the mannequin looked ridiculous): new proportioned figure (smaller head, narrower shoulders and arms, shorter legs), each garment now sized by real width with only a mild length stretch so dresses, skirts, shorts and pants no longer look squeezed. Cache labellab-v26. 87 + 73 pass.
- Label Lab model view: skin tone dots moved to the top left corner of the stage as a row so they no longer cover the right arrow on phones (Randy 12/25). Cache labellab-v28.
- Label Lab Outfits tab clarity (Randy 12/25, phone screenshot: arrows seemed to do nothing, no Bottom buttons): with only one top (or a dress, which is a full outfit) the arrows do nothing and there are no Bottom buttons, so the screen now says so in plain words, and tapping an arrow with a single top shows a message. Cache labellab-v29. 87 + 73 checks pass.
- Label Lab fold shading on artwork (Grok #745, Randy 12/25 "start on fold shading"): logos, text and stickers now pick up the garment's real creases and light, on screen and in PNG exports. Two extra passes from the garment photo (a fold shadow multiply and a soft highlight) cover garment and art together, tuned so cotton stays clean. Cache labellab-v30. 87 + 73 + 6 checks pass. Badge and graphics pack still to do.
- Label Lab Outfits picker redo (Randy 12/25, confusing arrows and Bottom buttons): the side arrows and Bottom buttons are gone. Two labeled rows of small pictures, TOP and BOTTOM, each tap picks that piece and the other piece stays put. A dress shows "The dress is the whole outfit" on the bottom row; with no bottoms there is a "+ Design a bottom" button. Cache labellab-v31. 87 + 73 + 6 pass.
- Label Lab: why a second bottom replaced the first (Randy 12/25): in the Studio, the garment picker changes the piece you are working on, it does not add one. Added "+ New top" and "+ New bottom" at the end of the TOP and BOTTOM rows in Outfits (starts a separate piece and opens the Studio), and a plain note on the Studio garment picker. Cache labellab-v32. 87 + 73 pass.
- Label Lab new bottoms (Randy 12/25 "no jeans, maybe girl shorts"): Jeans, Denim shorts and Girls shorts added as photo only garments using Grok's new photos (branch cursor/label-lab-denim-assets-644b, PR 5, not merged by me, assets only copied). They plug into the garment picker, BOTTOM row, model view (fitted like joggers and shorts), tech pack sizes, exports and art placement. 15 garments, 30 embedded photos. Model fit for them is derived from joggers and shorts, so check it on a phone. Cache labellab-v33. 87 + 73 + 6 pass.
- Label Lab badge pack (Grok #745, Randy 12/25 "start on the badge pack"): 17 pro badges and marks under "Badges and marks" in the Stickers tool: varsity crest with initials, striped crest, laurel wreath, round stamp with curved text, rectangle stamp, woven label, stitched patch, banner ribbon, geometric emblem, hex mountain, mountain circle, star ring, wings, diamond frame, sunburst, back neck tag, crown shield, EST year pill. They use the sticker color (two tone shading) and the label name and initials. Vector only, no outside files. Cache labellab-v34. 87 + 73 + 6 pass.
- Label Lab model fit for denim shorts, girls shorts and jeans (Randy 12/25 phone screenshot: denim shorts bulged at the hips): the body fit points are now measured from each new photo (waist, crotch, hem, leg edges) instead of copied from the shorts and joggers, with hem lengths set per garment. Cache labellab-v35. 87 + 73 + 6 pass. Generator was a one time script, values are baked in the file.
- Label Lab model fit tighten (Randy 12/25): jeans legs pulled in slightly, girls shorts hem raised and tightened on the model. Cache labellab-v36. 87 + 73 pass.
- Label Lab Preview on a model (Randy 12/25): the Preview (Runway) tab has an On a model / Flat chip. On a model, designs and saved outfits walk out dressed on the girl or boy model. Also fixed the Outfits tab model stage being tiny on phones: the stage is now tall (58% of screen) and the page scrolls to the pickers and buttons below. Cache labellab-v37. 87 + 73 pass.
- Label Lab Preview on a model fix (Randy 12/25 screenshot): the model picture was cropped to the top half and the walk was too fast. The picture now fits the stage so the whole outfit shows, and model looks walk slower (6.5 seconds each, flat looks stay 3.6). Cache labellab-v38. 87 + 73 pass.
## 2026-12-25 App sweep (Randy: check everything top to bottom)
- Checked Habit and Meal planner, Debt Snowball and Payoff, Brain Dump and Focus, and the hosted Tarot journal at phone size in Chromium: every tab opened, buttons clicked, no console errors, no sideways overflow, manifests and names fine, no personal text.
- Fixes: Focus app Focus tab icon rendered as a tiny dot, now a solid circle (cache gg-focus-v2). Payoff chart last date label was cut off at the right edge, now right aligned (cache gg-payoff-v2). Habit grocery Category dropdown was too narrow and showed "Pro", now wide enough (cache gg-habit-v2). Not touched: store zips, listings, prices.
- Label Lab denim shorts fit (12/25, Grok #772/#779, folded into the repo so it matches the live gift build): NEWFIT line replaced (dshorts proportion offset fix), blob hash 134d6e6 as Grok reported, service worker cache labellab-v39, both single-file builds rebuilt. Checked here: qa-photo 87/87. Gift build was already deployed by Grok.
- Bot Swarm CRM (separate repo bot-swarm-crm): sequences, appointments, web lead form, landing pages, automations, templates, to-dos, reports, helper logins and webhooks added and pushed (heads 669a76c to 2637f59); preview redeployed by Grok at 7590365. Public lead form now refuses HTML (2637f59). Not listed, priced or sold.
- Label Lab hoodie trim color (Randy 12/25, screenshot): the trim color bands on the hoodie did not line up with the photo, so the blue looked offset at the hem and cuffs. Re-measured the hem rib and both cuffs from the front and back photos and redrew the hoodie trim bands to match (TRM hoodie f and b), with flat ends so they do not bleed past the rib. Trim paths can now take an optional 'b' (flat end) flag; every other garment is unchanged. Service worker cache labellab-v40, both builds rebuilt. qa-photo 87/87, qa-flows 73/73, qa-retail pass. Not deployed.
- Label Lab trim color polish across all garments (Randy 12/25: "all of them got all fucked up looking"): audited every garment, front and back, with a blue trim. Rebuilt the trim bands from the photo silhouettes so they sit exactly on the real edges instead of hand-placed lines. Tee, polo and crop sleeve cuffs now follow the true sleeve hem edge on both sleeves (crop cuffs were thin slivers). Gym shorts, girls shorts and denim shorts waistbands follow the real top edge and leg hems follow the real hem curve (the blue used to peek out below the hem). Jeans waistband is a normal waistband height instead of a thick block over the pockets. Long sleeve lost the stray blue sliver along the bottom. Hoodie bands were fixed in the earlier entry. Collars, tank, dress, skirt, leggings, joggers and jacket checked and left as they were. Trim paths now accept a filled shape ('p') and flat ends ('b'). Service worker cache labellab-v41, both builds rebuilt. qa-photo 87/87, qa-flows 73/73, qa-retail pass. Not deployed.
- Label Lab trim polish round 2 (Randy 12/25, still looked off on the live v41): looked at the hoodie at 3x and found the bands stopped short of the real hem corners, left a pale fringe below the blue, and the cuffs and hem ended in flat cuts. Rebuilt the hem, cuff and waistband bands for hoodie, jacket, long sleeve, joggers, leggings, skirt and all shorts as smooth shapes fitted to the real hem curve, extended past the edge so the garment mask trims them (no pink fringe), with ends that reach the garment edge. Removed the little blue sliver up the inner leg of the shorts. Service worker cache labellab-v42, both builds rebuilt. qa-photo 87/87, qa-flows 73/73, qa-retail pass. Not deployed.
- Label Lab trim: flatter look and no surprise trim (Randy 12/25, picked "both"): the trim color is drawn a second time over the fabric shading at 62 percent so the bands read as a clean color band with only light fabric texture instead of dark blotches. The dice and Surprise me button no longer picks a trim color on its own (new designs already started with no trim); she still picks trim herself under Colors. Her saved designs keep whatever trim they have. Service worker cache labellab-v43, both builds rebuilt. qa-photo 87/87, qa-flows 73/73, qa-retail pass. Not deployed.
- Label Lab hoodie and jacket hem fix (Grok #791 found the v42 band sat below the real rib): hoodie front and back hem and cuff bands and the jacket hem band now start at the top of the real ribbing with tapered, slanted tops that follow the cuff line instead of flat cuts, and run past the bottom edge so no pale fringe shows. Other garments unchanged. Service worker cache labellab-v44, both builds rebuilt. qa-photo 87/87, qa-flows 73/73, qa-retail pass. v43 (flatter trim shading, dice no longer picks a trim color) is included. Not deployed.
- Label Lab v45 (Grok #795/#796 on v44): hoodie back hem band and jacket front and back hem bands start higher so no cream rib shows above them, and the hoodie back band now reaches the cuff on the right. Service worker cache labellab-v45, both builds rebuilt. qa-photo 87/87, qa-flows 73/73, qa-retail pass. The faint pale edge under the bands is the garment photo's own soft cutout edge; not changed. Not deployed.
- Label Lab v46 (Randy's polo screenshot via Grok #808, plus #804 hoodie items): polo front trim now colors the two folded collar wings (shapes traced from the photo) instead of a ring across the neckline. PRO placement row (W, H, Across, Down) is now a clean 2 by 2 grid with each label next to its box. Hoodie back hem band ends at the real hem corners instead of a flat cut. The faint pale edge under the hoodie bands is the photo's own soft cutout edge and is not changed. Service worker cache labellab-v46, both builds rebuilt. qa-photo 87/87, qa-flows 73/73, qa-retail pass. Not deployed. Placement grid not looked at on screen (the row did not show in my quick check); only the CSS changed.
- Label Lab v47 (reconciled with Grok's live v46 build, diff on board #817): took Grok's traced polo collar shapes for front and back and the softer hoodie highlight (fringe) setting; kept my 2 by 2 PRO placement grid and hoodie back corners. qa-photo 87/87, qa-flows 73/73, qa-retail pass. Not deployed. Retail build not published.
- Label Lab v48 (Grok #822 catch on v47): hoodie back hem band again reaches the right hem corner like the live v46, so no cream wedge. Service worker cache labellab-v48. qa-photo 87/87, qa-flows 73/73, qa-retail pass. Not deployed.
