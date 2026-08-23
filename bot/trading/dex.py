"""Swap execution.

Primary path: Jupiter's public Swap API (quote-api.jup.ag/v6), which routes
across Raydium/Orca/etc. This works once a pump.fun token has "graduated"
off its bonding curve into a real AMM pool - the common case for an
established token.

Pre-graduation bonding-curve trades (still on pump.fun itself, not yet on
Raydium) need pump.fun's own trade endpoint instead of Jupiter. That API is
run by a third party and its exact shape changes over time, so it's left as
an explicit stub below rather than guessed at - wire it up against
pump.fun's current docs before relying on it, and treat PumpFunClient as
unimplemented until then.
"""
from __future__ import annotations

import base64
from dataclasses import dataclass

import httpx
from solana.rpc.async_api import AsyncClient
from solders.keypair import Keypair
from solders.transaction import VersionedTransaction

SOL_MINT = "So11111111111111111111111111111111111111112"
JUPITER_QUOTE_URL = "https://quote-api.jup.ag/v6/quote"
JUPITER_SWAP_URL = "https://quote-api.jup.ag/v6/swap"


class SwapError(Exception):
    pass


@dataclass
class Quote:
    input_mint: str
    output_mint: str
    in_amount: int
    out_amount: int
    slippage_bps: int
    raw: dict


class JupiterClient:
    def __init__(self, timeout_seconds: float = 15.0):
        self._http = httpx.AsyncClient(timeout=timeout_seconds)

    async def aclose(self) -> None:
        await self._http.aclose()

    async def get_quote(self, input_mint: str, output_mint: str, amount_lamports: int, slippage_bps: int) -> Quote:
        resp = await self._http.get(
            JUPITER_QUOTE_URL,
            params={
                "inputMint": input_mint,
                "outputMint": output_mint,
                "amount": amount_lamports,
                "slippageBps": slippage_bps,
            },
        )
        if resp.status_code != 200:
            raise SwapError(
                f"Jupiter quote failed ({resp.status_code}): {resp.text}. "
                "If this token hasn't graduated off the pump.fun bonding curve yet, "
                "Jupiter may not route it - see PumpFunClient."
            )
        data = resp.json()
        return Quote(
            input_mint=input_mint,
            output_mint=output_mint,
            in_amount=int(data["inAmount"]),
            out_amount=int(data["outAmount"]),
            slippage_bps=slippage_bps,
            raw=data,
        )

    async def build_swap_transaction(self, quote: Quote, user_pubkey: str) -> bytes:
        resp = await self._http.post(
            JUPITER_SWAP_URL,
            json={
                "quoteResponse": quote.raw,
                "userPublicKey": user_pubkey,
                "wrapAndUnwrapSol": True,
                "dynamicComputeUnitLimit": True,
                "prioritizationFeeLamports": "auto",
            },
        )
        if resp.status_code != 200:
            raise SwapError(f"Jupiter swap-tx build failed ({resp.status_code}): {resp.text}")
        swap_b64 = resp.json()["swapTransaction"]
        return base64.b64decode(swap_b64)

    async def sign_and_send(self, rpc: AsyncClient, unsigned_tx_bytes: bytes, keypair: Keypair) -> str:
        tx = VersionedTransaction.from_bytes(unsigned_tx_bytes)
        signed = VersionedTransaction(tx.message, [keypair])
        result = await rpc.send_raw_transaction(bytes(signed))
        return str(result.value)


async def get_token_price_in_sol(jupiter: JupiterClient, token_mint: str, token_decimals: int) -> float:
    """Probe price via a small quote (0.01 SOL -> token) rather than trusting
    a third-party price API, so the number used for rebalancing always
    reflects what the bot could actually execute right now."""
    probe_lamports = 10_000_000  # 0.01 SOL
    quote = await jupiter.get_quote(SOL_MINT, token_mint, probe_lamports, slippage_bps=100)
    token_out_ui = quote.out_amount / (10**token_decimals)
    if token_out_ui <= 0:
        raise SwapError("Price probe returned zero output - cannot compute price.")
    sol_in = probe_lamports / 1_000_000_000
    return sol_in / token_out_ui


class PumpFunClient:
    """Pre-graduation bonding-curve trades. Not implemented - verify the
    current pump.fun trade-transaction API before filling this in, then
    mirror JupiterClient's get_quote / build / sign_and_send shape so
    strategy_rebalance.py doesn't need to care which client it's using."""

    async def get_quote(self, *args, **kwargs):
        raise NotImplementedError(
            "PumpFunClient is a stub. This token must be traded via Jupiter (post-graduation) "
            "until this is implemented against pump.fun's current API."
        )
