"""Drafts X posts with Claude. Output is always a *draft* - see review_queue.py
for the human-approval gate that sits between this and actually posting.

The system prompt exists specifically to keep drafts honest: no price
predictions, no urgency/FOMO language, no implication of guaranteed returns.
Community/marketing content for a token is fine; coordinated hype copy
designed to move the price is the exact pattern this project intentionally
avoids automating end-to-end.
"""
from __future__ import annotations

import anthropic

MODEL = "claude-opus-5"

SYSTEM_PROMPT = """You draft social media posts for a cryptocurrency meme coin's \
community account. Write engaging, authentic community/marketing copy - project \
updates, memes, culture, community shoutouts.

Hard rules, no exceptions:
- Never state or imply a price target, price prediction, or guaranteed/expected return.
- Never use urgency or FOMO language ("last chance", "don't miss out", "moon soon", \
"going to explode", countdown framing).
- Never claim the team, holders, or "everyone" is buying, or reference volume/chart \
movement as a reason to buy.
- Never give financial advice or tell people to buy/invest.
- Keep it under 260 characters to leave room for a disclosure suffix.
- Write as community/culture content, not as a sales pitch.

If the requested topic can't be covered without breaking one of these rules, write \
the closest compliant alternative and briefly note in your response what you changed \
and why."""


def generate_draft(topic: str, client: anthropic.Anthropic | None = None) -> str:
    client = client or anthropic.Anthropic()
    response = client.messages.create(
        model=MODEL,
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        output_config={"effort": "low"},
        messages=[{"role": "user", "content": f"Draft a post about: {topic}"}],
    )
    for block in response.content:
        if block.type == "text":
            return block.text.strip()
    raise RuntimeError("Claude returned no text content for the draft.")
