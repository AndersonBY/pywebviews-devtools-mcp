from __future__ import annotations

from collections import deque
from threading import Lock
from typing import Any


class RingBuffer:
    def __init__(self, limit: int = 200) -> None:
        self._items: deque[dict[str, Any]] = deque(maxlen=limit)
        self._lock = Lock()

    def append(self, item: dict[str, Any]) -> None:
        with self._lock:
            self._items.append(item)

    def page(self, offset: int = 0, limit: int = 50) -> dict[str, Any]:
        with self._lock:
            items = list(self._items)

        safe_offset = max(offset, 0)
        safe_limit = min(max(limit, 1), 200)
        page_items = items[safe_offset : safe_offset + safe_limit]
        next_offset = safe_offset + len(page_items)

        return {
            "items": page_items,
            "total": len(items),
            "offset": safe_offset,
            "limit": safe_limit,
            "nextOffset": next_offset if next_offset < len(items) else None,
        }
