"""Thin wrapper around the X API v2 for posting only. Requires user-context
OAuth 1.0a credentials (API key/secret + access token/secret) - these belong
to the account that will post, generated from the X developer portal."""
from __future__ import annotations

import tweepy

from bot.config import ContentConfig


class XClient:
    def __init__(self, cfg: ContentConfig):
        missing = [
            name for name, val in (
                ("X_API_KEY", cfg.x_api_key),
                ("X_API_SECRET", cfg.x_api_secret),
                ("X_ACCESS_TOKEN", cfg.x_access_token),
                ("X_ACCESS_SECRET", cfg.x_access_secret),
            ) if not val
        ]
        if missing:
            raise RuntimeError(f"Missing X API credentials in .env: {', '.join(missing)}")

        self._client = tweepy.Client(
            consumer_key=cfg.x_api_key,
            consumer_secret=cfg.x_api_secret,
            access_token=cfg.x_access_token,
            access_token_secret=cfg.x_access_secret,
        )
        self._disclosure_tag = cfg.disclosure_tag

    def post(self, text: str) -> str:
        full_text = f"{text}{self._disclosure_tag}"
        if len(full_text) > 280:
            full_text = full_text[: 280 - len(self._disclosure_tag)] + self._disclosure_tag
        resp = self._client.create_tweet(text=full_text)
        return str(resp.data["id"])
