from __future__ import annotations

from dataclasses import dataclass
import os
from typing import Optional

from .config import HelperConfig
from .patching import patch_webview
from .registry import DevtoolsRegistry
from .server import HelperServer


@dataclass(frozen=True)
class EnableResult:
    enabled: bool
    helper_url: Optional[str] = None
    token: Optional[str] = None
    reason: Optional[str] = None


_ENABLE_RESULT: EnableResult | None = None
_REGISTRY = DevtoolsRegistry()
_SERVER: HelperServer | None = None


def remote_debugging_port() -> int | None:
    return HelperConfig.from_env().remote_debugging_port


def enable() -> EnableResult:
    global _ENABLE_RESULT, _SERVER
    if _ENABLE_RESULT is not None:
        return _ENABLE_RESULT

    if os.environ.get("PYWEBVIEW_DEVTOOLS") in {None, "", "0", "false", "False"}:
        _ENABLE_RESULT = EnableResult(enabled=False, reason="PYWEBVIEW_DEVTOOLS is not enabled")
        return _ENABLE_RESULT

    config = HelperConfig.from_env()
    try:
        import webview
    except ImportError:
        pass
    else:
        patch_webview(webview, _REGISTRY)
    _SERVER = HelperServer(config, _REGISTRY)
    _SERVER.start()
    _ENABLE_RESULT = EnableResult(enabled=True, helper_url=_SERVER.url, token=config.token)
    return _ENABLE_RESULT
