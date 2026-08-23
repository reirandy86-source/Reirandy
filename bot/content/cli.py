from __future__ import annotations

import argparse

from bot.config import load_content_config
from bot.content.generator import generate_draft
from bot.content.review_queue import ReviewQueue
from bot.content.x_client import XClient


def cmd_draft(args: argparse.Namespace) -> None:
    cfg = load_content_config()
    queue = ReviewQueue(cfg.queue_path)
    text = generate_draft(args.topic)
    draft = queue.add(topic=args.topic, text=text)
    print(f"Draft {draft.id} (pending review):\n{draft.text}")


def cmd_list(args: argparse.Namespace) -> None:
    cfg = load_content_config()
    queue = ReviewQueue(cfg.queue_path)
    for d in queue.list(status=args.status):
        print(f"[{d['status']}] {d['id']}: {d['text']}")


def cmd_approve(args: argparse.Namespace) -> None:
    cfg = load_content_config()
    queue = ReviewQueue(cfg.queue_path)
    draft = queue.get(args.draft_id)
    if draft is None:
        print(f"No draft with id {args.draft_id}")
        return
    queue.mark_approved(args.draft_id)
    x = XClient(cfg)
    tweet_id = x.post(draft["text"])
    queue.mark_posted(args.draft_id, tweet_id)
    print(f"Posted: https://x.com/i/web/status/{tweet_id}")


def cmd_reject(args: argparse.Namespace) -> None:
    cfg = load_content_config()
    queue = ReviewQueue(cfg.queue_path)
    queue.mark_rejected(args.draft_id)
    print(f"Draft {args.draft_id} rejected.")


def main() -> None:
    parser = argparse.ArgumentParser(prog="content-bot")
    sub = parser.add_subparsers(dest="command", required=True)

    p_draft = sub.add_parser("draft", help="Generate a new post draft for review")
    p_draft.add_argument("topic", help="What the post should be about")
    p_draft.set_defaults(func=cmd_draft)

    p_list = sub.add_parser("list", help="List drafts")
    p_list.add_argument("--status", default=None, choices=["pending", "approved", "rejected", "posted"])
    p_list.set_defaults(func=cmd_list)

    p_approve = sub.add_parser("approve", help="Approve a draft and post it to X")
    p_approve.add_argument("draft_id")
    p_approve.set_defaults(func=cmd_approve)

    p_reject = sub.add_parser("reject", help="Reject a draft")
    p_reject.add_argument("draft_id")
    p_reject.set_defaults(func=cmd_reject)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
