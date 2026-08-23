"""Tiny JSON-file state store: trade history + a rolling daily-spend counter.
No database needed at this scale, and a flat file is easy for the dashboard
to read without needing wallet credentials."""
from __future__ import annotations

import json
import os
import threading
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Optional


@dataclass
class Trade:
    timestamp: str
    side: str  # "buy" or "sell" (buy = SOL -> token)
    amount_sol: float
    tx_signature: Optional[str]
    dry_run: bool
    note: str = ""


@dataclass
class State:
    trades: list = field(default_factory=list)
    daily_spend_date: str = ""
    daily_spend_sol: float = 0.0
    last_rebalance_at: str = ""


class StateStore:
    def __init__(self, path: str):
        self.path = path
        self._lock = threading.Lock()
        if not os.path.exists(path):
            self._write(State())

    def _read(self) -> State:
        with open(self.path) as f:
            data = json.load(f)
        return State(**data)

    def _write(self, state: State) -> None:
        tmp_path = f"{self.path}.tmp"
        with open(tmp_path, "w") as f:
            json.dump(asdict(state), f, indent=2, default=str)
        os.replace(tmp_path, self.path)

    def today_spend(self) -> float:
        today = datetime.now(timezone.utc).date().isoformat()
        with self._lock:
            state = self._read()
            if state.daily_spend_date != today:
                return 0.0
            return state.daily_spend_sol

    def record_trade(self, trade: Trade) -> None:
        today = datetime.now(timezone.utc).date().isoformat()
        with self._lock:
            state = self._read()
            state.trades.append(asdict(trade))
            state.trades = state.trades[-500:]  # bounded history
            if state.daily_spend_date != today:
                state.daily_spend_date = today
                state.daily_spend_sol = 0.0
            if trade.side == "buy":
                state.daily_spend_sol += trade.amount_sol
            state.last_rebalance_at = trade.timestamp
            self._write(state)

    def recent_trades(self, limit: int = 20) -> list:
        with self._lock:
            return self._read().trades[-limit:]

    def last_rebalance_at(self) -> str:
        with self._lock:
            return self._read().last_rebalance_at


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()
