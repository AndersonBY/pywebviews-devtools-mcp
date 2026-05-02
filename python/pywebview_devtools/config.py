from __future__ import annotations

from dataclasses import dataclass
import os
import secrets


_GENERATED_TOKEN: str | None = None


def _int_env(name: str, default: int | None = None) -> int | None:
    value = os.environ.get(name)
    if value in {None, ""}:
        return default
    return int(value)


def _token_env() -> str:
    global _GENERATED_TOKEN

    token = os.environ.get("PYWEBVIEW_DEVTOOLS_TOKEN")
    if token:
        return token

    if _GENERATED_TOKEN is None:
        _GENERATED_TOKEN = secrets.token_urlsafe(32)
    return _GENERATED_TOKEN


@dataclass(frozen=True)
class HelperConfig:
    host: str
    port: int
    token: str
    remote_debugging_port: int | None
    allow_dialog_mock: bool

    @classmethod
    def from_env(cls) -> "HelperConfig":
        return cls(
            host=os.environ.get("PYWEBVIEW_DEVTOOLS_HOST", "127.0.0.1"),
            port=_int_env("PYWEBVIEW_DEVTOOLS_PORT", 0) or 0,
            token=_token_env(),
            remote_debugging_port=_int_env("PYWEBVIEW_REMOTE_DEBUGGING_PORT"),
            allow_dialog_mock=os.environ.get("PYWEBVIEW_DEVTOOLS_ALLOW_DIALOG_MOCK")
            in {"1", "true", "True"},
        )
