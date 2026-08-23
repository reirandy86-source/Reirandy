"""Read-only wallet balance lookups. Only needs a public key - never touches
the private key - so the dashboard process can safely import this module
without ever holding trading credentials."""
from __future__ import annotations

from dataclasses import dataclass

from solana.rpc.async_api import AsyncClient
from solana.rpc.models import TokenAccountOpts
from solders.pubkey import Pubkey

LAMPORTS_PER_SOL = 1_000_000_000
TOKEN_PROGRAM_ID = Pubkey.from_string("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA")


@dataclass
class Balances:
    sol: float
    token_amount: float
    token_decimals: int


async def get_balances(client: AsyncClient, owner: Pubkey, mint: Pubkey) -> Balances:
    sol_resp = await client.get_balance(owner)
    sol = sol_resp.value / LAMPORTS_PER_SOL

    token_amount = 0.0
    token_decimals = 0
    accounts = await client.get_token_accounts_by_owner_json_parsed(owner, TokenAccountOpts(mint=mint))
    for entry in accounts.value:
        info = entry.account.data.parsed["info"]
        token_amount += float(info["tokenAmount"]["uiAmountString"])
        token_decimals = int(info["tokenAmount"]["decimals"])

    return Balances(sol=sol, token_amount=token_amount, token_decimals=token_decimals)
