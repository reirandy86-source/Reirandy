"""Hard risk limits. Every proposed trade goes through here before it can be
sent, regardless of what the strategy computed. These checks fail closed:
any ambiguity blocks the trade rather than allowing it."""
from __future__ import annotations

import os
from dataclasses import dataclass

from bot.config import TradingConfig
from bot.trading.state import StateStore


class RiskLimitExceeded(Exception):
    pass


@dataclass
class ProposedTrade:
    side: str  # "buy" or "sell"
    amount_sol: float


def check_kill_switch(cfg: TradingConfig) -> None:
    if os.path.exists(cfg.kill_switch_path):
        raise RiskLimitExceeded(
            f"Kill switch file present at {cfg.kill_switch_path} - all trading is halted. "
            "Delete that file to resume."
        )


def validate_trade(cfg: TradingConfig, state: StateStore, trade: ProposedTrade, current_sol_balance: float) -> None:
    check_kill_switch(cfg)

    if trade.amount_sol <= 0:
        raise RiskLimitExceeded("Trade amount must be positive.")

    if trade.amount_sol > cfg.max_single_trade_sol:
        raise RiskLimitExceeded(
            f"Trade of {trade.amount_sol} SOL exceeds MAX_SINGLE_TRADE_SOL ({cfg.max_single_trade_sol})."
        )

    if trade.side == "buy":
        projected_spend = state.today_spend() + trade.amount_sol
        if projected_spend > cfg.max_daily_spend_sol:
            raise RiskLimitExceeded(
                f"Trade would bring today's spend to {projected_spend} SOL, "
                f"over MAX_DAILY_SPEND_SOL ({cfg.max_daily_spend_sol})."
            )
        remaining_after = current_sol_balance - trade.amount_sol
        if remaining_after < cfg.min_sol_reserve:
            raise RiskLimitExceeded(
                f"Trade would leave {remaining_after} SOL, below MIN_SOL_RESERVE "
                f"({cfg.min_sol_reserve}) needed for future transaction fees."
            )
