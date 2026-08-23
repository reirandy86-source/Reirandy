"""Rebalancing strategy: hold a target SOL/token split, trade only when the
current split has drifted past a threshold. This is portfolio maintenance on
a wallet you own - it is not designed to and must not be used to move the
token's market price (that's the risk limits' job to keep small regardless)."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

from bot.trading.risk import ProposedTrade


@dataclass
class Portfolio:
    sol_balance: float
    token_balance: float
    token_price_in_sol: float  # how much SOL one token is worth


def compute_rebalance_action(
    portfolio: Portfolio, target_sol_pct: float, threshold_pct: float
) -> Optional[ProposedTrade]:
    token_value_sol = portfolio.token_balance * portfolio.token_price_in_sol
    total_value_sol = portfolio.sol_balance + token_value_sol
    if total_value_sol <= 0:
        return None

    current_sol_pct = portfolio.sol_balance / total_value_sol
    drift = current_sol_pct - target_sol_pct

    if abs(drift) < threshold_pct:
        return None  # within tolerance band, do nothing

    if drift > 0:
        # Holding too much SOL relative to target -> buy token
        amount_sol = drift * total_value_sol
        return ProposedTrade(side="buy", amount_sol=round(amount_sol, 6))
    else:
        # Holding too little SOL relative to target -> sell token for SOL
        amount_sol = -drift * total_value_sol
        return ProposedTrade(side="sell", amount_sol=round(amount_sol, 6))
