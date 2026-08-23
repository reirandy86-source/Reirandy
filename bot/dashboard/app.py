"""Read-mostly dashboard. Deliberately never touches the trading wallet's
private key - it only reads public balances via RPC and the shared state/
queue files, and can post to X (using the X API credentials, not the wallet
key) once a human clicks approve. Run this as its own process, separate
from `bot.trading.cli run`.
"""
from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from solana.rpc.async_api import AsyncClient
from solders.pubkey import Pubkey

from bot.config import load_content_config, load_trading_config
from bot.content.review_queue import ReviewQueue
from bot.content.x_client import XClient
from bot.trading import wallet
from bot.trading.dex import JupiterClient, get_token_price_in_sol
from bot.trading.state import StateStore

app = FastAPI(title="Meme Coin Ops Dashboard")

trading_cfg = load_trading_config()
content_cfg = load_content_config()
state = StateStore(trading_cfg.state_path)
queue = ReviewQueue(content_cfg.queue_path)
rpc = AsyncClient(trading_cfg.rpc_url)
jupiter = JupiterClient()


@app.on_event("shutdown")
async def _shutdown():
    await rpc.close()
    await jupiter.aclose()

STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def index():
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get("/api/status")
async def status(wallet_address: str):
    """wallet_address is the *public* key only - the dashboard never needs
    and never receives the private key."""
    try:
        owner = Pubkey.from_string(wallet_address)
        mint = Pubkey.from_string(trading_cfg.token_mint)
        balances = await wallet.get_balances(rpc, owner, mint)
        price_sol = await get_token_price_in_sol(jupiter, trading_cfg.token_mint, balances.token_decimals or 6)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Could not read chain state: {e}")

    return {
        "wallet": wallet_address,
        "sol_balance": balances.sol,
        "token_balance": balances.token_amount,
        "token_price_sol": price_sol,
        "kill_switch_active": os.path.exists(trading_cfg.kill_switch_path),
        "daily_spend_sol": state.today_spend(),
        "max_daily_spend_sol": trading_cfg.max_daily_spend_sol,
        "recent_trades": state.recent_trades(20),
    }


@app.post("/api/killswitch/on")
def killswitch_on():
    with open(trading_cfg.kill_switch_path, "w") as f:
        f.write("Halted from dashboard.\n")
    return {"kill_switch_active": True}


@app.post("/api/killswitch/off")
def killswitch_off():
    if os.path.exists(trading_cfg.kill_switch_path):
        os.remove(trading_cfg.kill_switch_path)
    return {"kill_switch_active": False}


@app.get("/api/content/queue")
def content_queue(status: str | None = None):
    return queue.list(status=status)


@app.post("/api/content/{draft_id}/approve")
def approve_and_post(draft_id: str):
    draft = queue.get(draft_id)
    if draft is None:
        raise HTTPException(status_code=404, detail="Draft not found")
    if draft["status"] != "pending":
        raise HTTPException(status_code=409, detail=f"Draft is already {draft['status']}")
    queue.mark_approved(draft_id)
    try:
        x = XClient(content_cfg)
        tweet_id = x.post(draft["text"])
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Posting to X failed: {e}")
    return queue.mark_posted(draft_id, tweet_id)


@app.post("/api/content/{draft_id}/reject")
def reject(draft_id: str):
    if queue.get(draft_id) is None:
        raise HTTPException(status_code=404, detail="Draft not found")
    return queue.mark_rejected(draft_id)
