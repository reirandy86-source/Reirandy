"""A drafted post never reaches X without a human clicking approve, either in
the dashboard or via the CLI. This queue is the gate that enforces that -
posting.py's post_tweet() is only ever called from the approve path."""
from __future__ import annotations

import json
import os
import threading
import uuid
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Optional


@dataclass
class Draft:
    id: str
    topic: str
    text: str
    status: str  # "pending" | "approved" | "rejected" | "posted"
    created_at: str
    posted_tweet_id: Optional[str] = None


class ReviewQueue:
    def __init__(self, path: str):
        self.path = path
        self._lock = threading.Lock()
        if not os.path.exists(path):
            self._write([])

    def _read(self) -> list:
        with open(self.path) as f:
            return json.load(f)

    def _write(self, drafts: list) -> None:
        tmp_path = f"{self.path}.tmp"
        with open(tmp_path, "w") as f:
            json.dump(drafts, f, indent=2)
        os.replace(tmp_path, self.path)

    def add(self, topic: str, text: str) -> Draft:
        draft = Draft(
            id=uuid.uuid4().hex[:8],
            topic=topic,
            text=text,
            status="pending",
            created_at=datetime.now(timezone.utc).isoformat(),
        )
        with self._lock:
            drafts = self._read()
            drafts.append(asdict(draft))
            self._write(drafts)
        return draft

    def list(self, status: Optional[str] = None) -> list:
        with self._lock:
            drafts = self._read()
        if status:
            drafts = [d for d in drafts if d["status"] == status]
        return drafts

    def get(self, draft_id: str) -> Optional[dict]:
        for d in self.list():
            if d["id"] == draft_id:
                return d
        return None

    def _update(self, draft_id: str, **fields) -> dict:
        with self._lock:
            drafts = self._read()
            for d in drafts:
                if d["id"] == draft_id:
                    d.update(fields)
                    self._write(drafts)
                    return d
        raise KeyError(f"No draft with id {draft_id}")

    def mark_approved(self, draft_id: str) -> dict:
        return self._update(draft_id, status="approved")

    def mark_rejected(self, draft_id: str) -> dict:
        return self._update(draft_id, status="rejected")

    def mark_posted(self, draft_id: str, tweet_id: str) -> dict:
        return self._update(draft_id, status="posted", posted_tweet_id=tweet_id)
