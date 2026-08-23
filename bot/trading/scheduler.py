"""Main run loop: fetch balances/price, compute the rebalance action, run it
past risk limits, execute (or just log, if DRY_RUN), sleep, repeat."""
from __future__ import annotations

import asyncio
import logging

from solana.rpc.async_api import AsyncClient
from solders.keypair import Keypair
from solders.pubkey import Pubkey

from bot.config import TradingConfig
from bot.trading import wallet
from bot.trading.dex import JupiterClient, SOL_MINT, SwapError, get_token_price_in_sol
from bot.trading.risk import RiskLimitExceeded, validate_trade
from bot.trading.state import StateStore, Trade, now_iso
from bot.trading.strategy_rebalance import Portfolio, compute_rebalance_action

log = logging.getLogger("trading.scheduler")


async def run_once(cfg: TradingConfig, keypair: Keypair, rpc: AsyncClient, jupiter: JupiterClient, state: StateStore) -> None:
    owner = keypair.pubkey()
    mint = Pubkey.from_string(cfg.token_mint)

    balances = await wallet.get_balances(rpc, owner, mint)
    price_sol = await get_token_price_in_sol(jupiter, cfg.token_mint, balances.token_decimals or 6)

    portfolio = Portfolio(
        sol_balance=balances.sol,
        token_balance=balances.token_amount,
        token_price_in_sol=price_sol,
    )
    action = compute_rebalance_action(portfolio, cfg.target_sol_pct, cfg.rebalance_threshold_pct)

    if action is None:
        log.info("Within rebalance tolerance band, no trade needed. SOL=%.4f token=%.4f price=%.8f",
                  balances.sol, balances.token_amount, price_sol)
        return

    try:
        validate_trade(cfg, state, action, balances.sol)
    except RiskLimitExceeded as e:
        log.warning("Trade blocked by risk limits: %s", e)
        return

    if cfg.dry_run:
        log.info("[DRY RUN] Would %s %.6f SOL worth of token.", action.side, action.amount_sol)
        state.record_trade(Trade(
            timestamp=now_iso(), side=action.side, amount_sol=action.amount_sol,
            tx_signature=None, dry_run=True, note="dry run",
        ))
        return

    input_mint = SOL_MINT if action.side == "buy" else cfg.token_mint
    output_mint = cfg.token_mint if action.side == "buy" else SOL_MINT
    amount_lamports = int(action.amount_sol * 1_000_000_000) if action.side == "buy" else int(
        (action.amount_sol / price_sol) * (10**balances.token_decimals)
    )

    try:
        quote = await jupiter.get_quote(input_mint, output_mint, amount_lamports, cfg.max_slippage_bps)
        tx_bytes = await jupiter.build_swap_transaction(quote, str(owner))
        signature = await jupiter.sign_and_send(rpc, tx_bytes, keypair)
    except SwapError as e:
        log.error("Swap failed: %s", e)
        return

    log.info("Executed %s: %.6f SOL, tx=%s", action.side, action.amount_sol, signature)
    state.record_trade(Trade(
        timestamp=now_iso(), side=action.side, amount_sol=action.amount_sol,
        tx_signature=signature, dry_run=False,
    ))


async def _run_forever_async(cfg: TradingConfig, keypair: Keypair) -> None:
    state = StateStore(cfg.state_path)
    async with AsyncClient(cfg.rpc_url) as rpc:
        jupiter = JupiterClient()
        try:
            log.info(
                "Starting rebalance loop. dry_run=%s interval=%ss target_sol_pct=%s",
                cfg.dry_run, cfg.rebalance_interval_seconds, cfg.target_sol_pct,
            )
            while True:
                try:
                    await run_once(cfg, keypair, rpc, jupiter, state)
                except Exception:
                    log.exception("Unhandled error in rebalance loop iteration - will retry next interval.")
                await asyncio.sleep(cfg.rebalance_interval_seconds)
        finally:
            await jupiter.aclose()


def run_forever(cfg: TradingConfig, keypair: Keypair) -> None:
    asyncio.run(_run_forever_async(cfg, keypair))
