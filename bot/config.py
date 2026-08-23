"""Central config loader. Reads .env once; every module pulls settings from here
instead of calling os.environ directly, so there's one place that defines
defaults and required fields."""
from __future__ import annotations

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


def _float(name: str, default: float) -> float:
    return float(os.environ.get(name, default))


def _int(name: str, default: int) -> int:
    return int(os.environ.get(name, default))


def _bool(name: str, default: bool) -> bool:
    val = os.environ.get(name)
    if val is None:
        return default
    return val.strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class TradingConfig:
    rpc_url: str
    token_mint: str
    keystore_path: str
    state_path: str
    kill_switch_path: str
    target_sol_pct: float
    rebalance_threshold_pct: float
    rebalance_interval_seconds: int
    max_single_trade_sol: float
    max_daily_spend_sol: float
    min_sol_reserve: float
    max_slippage_bps: int
    dry_run: bool


@dataclass(frozen=True)
class ContentConfig:
    x_api_key: str
    x_api_secret: str
    x_access_token: str
    x_access_secret: str
    disclosure_tag: str
    queue_path: str


@dataclass(frozen=True)
class DashboardConfig:
    host: str
    port: int


def load_trading_config() -> TradingConfig:
    return TradingConfig(
        rpc_url=os.environ.get("SOLANA_RPC_URL", "https://api.mainnet-beta.solana.com"),
        token_mint=os.environ["TOKEN_MINT_ADDRESS"],
        keystore_path=os.environ.get("KEYSTORE_PATH", "./wallet.keystore.json"),
        state_path=os.environ.get("BOT_STATE_PATH", "./bot_state.json"),
        kill_switch_path=os.environ.get("KILL_SWITCH_PATH", "./KILL_SWITCH"),
        target_sol_pct=_float("TARGET_SOL_PCT", 0.70),
        rebalance_threshold_pct=_float("REBALANCE_THRESHOLD_PCT", 0.05),
        rebalance_interval_seconds=_int("REBALANCE_INTERVAL_SECONDS", 21600),
        max_single_trade_sol=_float("MAX_SINGLE_TRADE_SOL", 0.25),
        max_daily_spend_sol=_float("MAX_DAILY_SPEND_SOL", 1.0),
        min_sol_reserve=_float("MIN_SOL_RESERVE", 0.05),
        max_slippage_bps=_int("MAX_SLIPPAGE_BPS", 100),
        dry_run=_bool("DRY_RUN", True),
    )


def load_content_config() -> ContentConfig:
    return ContentConfig(
        x_api_key=os.environ.get("X_API_KEY", ""),
        x_api_secret=os.environ.get("X_API_SECRET", ""),
        x_access_token=os.environ.get("X_ACCESS_TOKEN", ""),
        x_access_secret=os.environ.get("X_ACCESS_SECRET", ""),
        disclosure_tag=os.environ.get("DISCLOSURE_TAG", " (AI-assisted)"),
        queue_path=os.environ.get("CONTENT_QUEUE_PATH", "./content_queue.json"),
    )


def load_dashboard_config() -> DashboardConfig:
    return DashboardConfig(
        host=os.environ.get("DASHBOARD_HOST", "127.0.0.1"),
        port=_int("DASHBOARD_PORT", 8000),
    )
