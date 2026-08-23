from __future__ import annotations

import argparse
import logging
import sys

from bot.config import load_trading_config
from bot.trading import keystore
from bot.trading.scheduler import run_forever


def cmd_keystore_init(args: argparse.Namespace) -> None:
    cfg = load_trading_config()
    password = keystore.prompt_password(confirm=True)
    pubkey = keystore.generate_new(cfg.keystore_path, password)
    print(f"New wallet created: {pubkey}")
    print(f"Encrypted keystore written to {cfg.keystore_path}")
    print("Fund this address with a small amount of SOL before running `run`.")


def cmd_keystore_import(args: argparse.Namespace) -> None:
    cfg = load_trading_config()
    with open(args.secret_key_json) as f:
        import json
        secret_bytes = bytes(json.load(f))
    password = keystore.prompt_password(confirm=True)
    pubkey = keystore.import_existing(cfg.keystore_path, password, secret_bytes)
    print(f"Imported wallet: {pubkey}")
    print(f"Encrypted keystore written to {cfg.keystore_path}")


def cmd_run(args: argparse.Namespace) -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    cfg = load_trading_config()
    password = keystore.prompt_password()
    kp = keystore.load(cfg.keystore_path, password)

    if not cfg.dry_run:
        confirm = input(
            f"DRY_RUN is off - this will place REAL trades from {kp.pubkey()} "
            f"up to {cfg.max_single_trade_sol} SOL per trade. Type 'yes' to continue: "
        )
        if confirm.strip().lower() != "yes":
            print("Aborted.")
            sys.exit(1)

    run_forever(cfg, kp)


def main() -> None:
    parser = argparse.ArgumentParser(prog="trading-bot")
    sub = parser.add_subparsers(dest="command", required=True)

    p_init = sub.add_parser("keystore-init", help="Generate a new wallet and encrypt it locally")
    p_init.set_defaults(func=cmd_keystore_init)

    p_import = sub.add_parser("keystore-import", help="Encrypt an existing Solana CLI keypair JSON")
    p_import.add_argument("secret_key_json", help="Path to a Solana CLI-style [byte,byte,...] keypair JSON file")
    p_import.set_defaults(func=cmd_keystore_import)

    p_run = sub.add_parser("run", help="Start the rebalancing loop")
    p_run.set_defaults(func=cmd_run)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
