# Meme Coin Ops

Two independent pieces for managing a Solana wallet and a token's community
presence, built to hold real funds and post to a real X account safely.

**What this is not:** a system for buying your own token to move its chart,
or for posting coordinated hype timed to trades. That combination is market
manipulation and undisclosed coordinated inauthentic behavior, and neither
piece here is designed to do it — the trading bot only rebalances a
portfolio you hold (buys and sells are driven by portfolio drift, not by
chart-watching or timing around posts), and every post requires a human to
click "approve" before it goes out, with an AI-disclosure suffix appended
automatically.

## Layout

```
bot/
  config.py              # loads .env into typed config objects
  trading/
    keystore.py           # password-encrypted local wallet (Fernet + PBKDF2)
    wallet.py              # read-only balance lookups (public key only)
    dex.py                  # Jupiter swap client + pump.fun stub
    risk.py                  # hard limits every trade must pass
    strategy_rebalance.py     # target SOL/token split, drift-triggered trades
    state.py                   # trade history + daily spend tracking
    scheduler.py                 # the run loop
    cli.py                        # `keystore-init`, `keystore-import`, `run`
  content/
    generator.py            # Claude drafts posts, with hard anti-hype rules
    review_queue.py          # pending/approved/rejected/posted drafts
    x_client.py                # posts to X API v2 (only called after approval)
    cli.py                       # `draft`, `list`, `approve`, `reject`
  dashboard/
    app.py                    # FastAPI: read-only balances + review queue UI
    static/index.html          # no-build vanilla JS frontend
```

## Setup

```bash
pip install -r requirements.txt
cp .env.example .env
# edit .env: RPC URL if you have a better one, risk limits, X API keys
```

`ANTHROPIC_API_KEY` is read from your environment the same way the rest of
your Claude setup already resolves credentials — no separate step needed if
`ant auth login` or `ANTHROPIC_API_KEY` is already configured.

### 1. Create the trading wallet

```bash
python -m bot.trading.cli keystore-init
```

Prompts for a password (12+ chars) and writes an encrypted keystore file
(`wallet.keystore.json` by default — **never commit this**, it's already in
`.gitignore`). Prints the new wallet's public address. Fund it with a small
amount of SOL before running the bot — start smaller than you think you need.

To use an existing wallet instead, export its Solana CLI keypair JSON and run
`keystore-import <path>` instead of `keystore-init`.

### 2. Run the rebalancing bot

```bash
python -m bot.trading.cli run
```

Defaults to `DRY_RUN=true` in `.env.example` — it will log every trade it
*would* make without ever sending a transaction. Watch a few cycles of
dry-run output before flipping `DRY_RUN=false`. When live, every trade still
has to clear `risk.py`'s limits (`MAX_SINGLE_TRADE_SOL`, `MAX_DAILY_SPEND_SOL`,
`MIN_SOL_RESERVE`, `MAX_SLIPPAGE_BPS`) regardless of what the strategy wants —
tune those in `.env` before going live, they're conservative by default.

**Kill switch:** create a file at `KILL_SWITCH_PATH` (default `./KILL_SWITCH`)
and the bot refuses to trade until it's deleted — or use the dashboard's
"Halt trading now" button, which does the same thing.

Note on venue: this only trades tokens Jupiter can route, which means a
pump.fun token that's already "graduated" off its bonding curve onto a real
AMM pool. A token still on the bonding curve needs pump.fun's own trade API,
which `dex.py`'s `PumpFunClient` stubs out rather than guesses at — see the
comment there before relying on it.

### 3. Generate and review content

```bash
python -m bot.content.cli draft "this week's community update"
python -m bot.content.cli list --status pending
python -m bot.content.cli approve <draft_id>   # posts to X
python -m bot.content.cli reject <draft_id>
```

`generator.py`'s system prompt hard-blocks price predictions, urgency/FOMO
language, and buy-signal framing — if you need different guardrails, edit
that prompt directly rather than routing around it. Posting requires X API
v2 user-context credentials (`X_API_KEY`/`X_API_SECRET`/`X_ACCESS_TOKEN`/
`X_ACCESS_SECRET`) from the X developer portal for the account that will post.

### 4. Dashboard

```bash
uvicorn bot.dashboard.app:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`, paste in the wallet's **public** key (never a
private key — the dashboard process never has access to trading credentials,
by design) to see balances, recent trades, and the daily-spend meter, and use
it to review/approve/reject content drafts. Run this as a separate process
from `bot.trading.cli run` — they only share state through the JSON files in
`.env`, not through any shared credentials.

## Safety notes

- The keystore password is not recoverable. Losing it means losing the
  wallet's funds — there's no backdoor, on purpose.
- Start every new configuration in dry-run mode and watch it for at least a
  full day of cycles before going live.
- `MAX_SINGLE_TRADE_SOL` and `MAX_DAILY_SPEND_SOL` are your real backstop
  against a bug or a bad price feed — don't set them to more than you're
  willing to lose to a mistake.
- This is not financial, legal, or tax advice, and meme coins are extremely
  high-risk. You are responsible for complying with the securities/commodities
  law and platform policies (X's automation and authenticity rules included)
  that apply in your jurisdiction.
