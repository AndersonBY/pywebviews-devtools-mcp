from __future__ import annotations

from functools import wraps
from typing import Any

from .registry import DevtoolsRegistry, NamedCallable


_WEBVIEW_PATCH_MARKER = "_pywebview_devtools_patched"
_WINDOW_EXPOSE_PATCH_MARKER = "_pywebview_devtools_expose_patched"


def _argument(args: tuple[Any, ...], kwargs: dict[str, Any], index: int, name: str, default: Any = None) -> Any:
    if name in kwargs:
        return kwargs[name]
    if len(args) > index:
        return args[index]
    return default


def patch_webview(webview_module: Any, registry: DevtoolsRegistry) -> None:
    if getattr(webview_module, _WEBVIEW_PATCH_MARKER, False):
        return

    original_create_window = webview_module.create_window

    @wraps(original_create_window)
    def create_window(*args: Any, **kwargs: Any) -> Any:
        title = _argument(args, kwargs, 0, "title")
        url = _argument(args, kwargs, 1, "url")
        js_api = _argument(args, kwargs, 3, "js_api")
        window = original_create_window(*args, **kwargs)
        options = dict(kwargs)
        options["title"] = title
        options["url"] = url
        registry.register_window(window, js_api=js_api, options=options)
        patch_window_expose(window, registry)
        return window

    webview_module.create_window = create_window
    setattr(webview_module, _WEBVIEW_PATCH_MARKER, True)


def patch_window_expose(window: Any, registry: DevtoolsRegistry) -> None:
    if getattr(window, _WINDOW_EXPOSE_PATCH_MARKER, False):
        return
    if not hasattr(window, "expose"):
        return

    original_expose = window.expose

    @wraps(original_expose)
    def expose(*functions: NamedCallable) -> Any:
        result = original_expose(*functions)
        registry.register_exposed_functions(window, functions)
        return result

    window.expose = expose
    setattr(window, _WINDOW_EXPOSE_PATCH_MARKER, True)
