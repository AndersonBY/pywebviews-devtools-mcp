from __future__ import annotations

from threading import Lock
from typing import Any


class DialogMocker:
    def __init__(self, enabled: bool = False) -> None:
        self.enabled = enabled
        self._lock = Lock()
        self._response: Any = None
        self._has_response = False

    def set_response(self, response: Any) -> dict[str, Any]:
        if not self.enabled:
            return {
                "ok": False,
                "error": {
                    "name": "RuntimeError",
                    "message": "Dialog mocking is disabled",
                },
            }
        with self._lock:
            self._response = response
            self._has_response = True
        return {"ok": True}

    def consume(self) -> Any:
        with self._lock:
            if not self._has_response:
                return None
            response = self._response
            self._response = None
            self._has_response = False
            return response

    def consume_queued(self) -> tuple[bool, Any]:
        with self._lock:
            if not self._has_response:
                return False, None
            response = self._response
            self._response = None
            self._has_response = False
            return True, response
