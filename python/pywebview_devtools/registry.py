from __future__ import annotations

from dataclasses import dataclass, field
import inspect
import traceback
from typing import Any, Callable, Protocol


WINDOW_METHODS: dict[str, tuple[str, ...]] = {
    "show": (),
    "hide": (),
    "resize": ("width", "height"),
    "move": ("x", "y"),
    "maximize": (),
    "minimize": (),
    "restore": (),
    "toggle_fullscreen": (),
    "load_url": ("url",),
    "load_html": ("html",),
    "load_css": ("css",),
    "clear_cookies": (),
    "get_cookies": (),
    "get_current_url": (),
    "create_file_dialog": ("dialog_type", "directory", "allow_multiple", "save_filename", "file_types"),
}


@dataclass
class WindowRecord:
    window: Any
    js_api: Any | None = None
    options: dict[str, Any] = field(default_factory=dict)
    exposed_functions: dict[str, NamedCallable] = field(default_factory=dict)


class NamedCallable(Protocol):
    __name__: str

    def __call__(self, *args: Any, **kwargs: Any) -> Any: ...


def _error(exc: BaseException) -> dict[str, Any]:
    return {
        "name": exc.__class__.__name__,
        "message": str(exc),
        "stack": "".join(traceback.format_exception(type(exc), exc, exc.__traceback__)),
    }


def _callable_params(func: Callable[..., Any]) -> list[str]:
    signature = inspect.signature(func)
    return [
        name
        for name, param in signature.parameters.items()
        if name != "self"
        and param.kind
        in {inspect.Parameter.POSITIONAL_OR_KEYWORD, inspect.Parameter.KEYWORD_ONLY}
    ]


class DevtoolsRegistry:
    def __init__(self) -> None:
        self._windows: dict[str, WindowRecord] = {}
        self._selected_window_id: str | None = None

    def register_window(
        self,
        window: Any,
        js_api: Any | None = None,
        options: dict[str, Any] | None = None,
    ) -> str:
        window_id = str(getattr(window, "uid", f"window-{len(self._windows) + 1}"))
        self._windows[window_id] = WindowRecord(
            window=window,
            js_api=js_api,
            options=options or {},
        )
        if self._selected_window_id is None:
            self._selected_window_id = window_id
        return window_id

    def register_exposed_functions(self, window: Any, functions: tuple[NamedCallable, ...]) -> None:
        window_id = str(getattr(window, "uid", self._selected_window_id or ""))
        record = self._windows[window_id]
        for func in functions:
            record.exposed_functions[func.__name__] = func

    def selected_window_id(self) -> str | None:
        return self._selected_window_id

    def select_window(self, window_id: str) -> dict[str, Any]:
        if window_id not in self._windows:
            return {"ok": False, "error": {"name": "KeyError", "message": f"Unknown window {window_id}"}}
        self._selected_window_id = window_id
        return {"ok": True, "windowId": window_id}

    def _record(self, window_id: str | None = None) -> WindowRecord:
        resolved = window_id or self._selected_window_id
        if not resolved or resolved not in self._windows:
            raise KeyError("No pywebview window is registered")
        return self._windows[resolved]

    def _resolve_window_id(self, window_id: str | None = None) -> str:
        resolved = window_id or self._selected_window_id
        if not resolved or resolved not in self._windows:
            raise KeyError("No pywebview window is registered")
        return resolved

    def list_windows(self) -> list[dict[str, Any]]:
        return [self._window_summary(window_id, record) for window_id, record in self._windows.items()]

    def get_window_state(self, window_id: str | None = None) -> dict[str, Any]:
        resolved = self._resolve_window_id(window_id)
        record = self._windows[resolved]
        return self._window_summary(resolved, record) | {
            "exposedApis": self.list_exposed_apis(resolved),
        }

    def _window_summary(self, window_id: str, record: WindowRecord) -> dict[str, Any]:
        window = record.window
        url = None
        if hasattr(window, "get_current_url"):
            try:
                url = window.get_current_url()
            except Exception:
                url = None
        return {
            "windowId": window_id,
            "title": getattr(window, "title", record.options.get("title")),
            "url": url,
            "width": getattr(window, "width", None),
            "height": getattr(window, "height", None),
            "x": getattr(window, "x", None),
            "y": getattr(window, "y", None),
            "selected": window_id == self._selected_window_id,
        }

    def call_window_method(self, window_id: str | None, method: str, params: dict[str, Any]) -> dict[str, Any]:
        if method not in WINDOW_METHODS:
            return {"ok": False, "error": {"name": "ValueError", "message": f"Window method {method} is not allowed"}}
        try:
            record = self._record(window_id)
            args = [params[name] for name in WINDOW_METHODS[method]]
            result = getattr(record.window, method)(*args)
            return {"ok": True, "result": result}
        except Exception as exc:
            return {"ok": False, "error": _error(exc)}

    def _api_functions(self, record: WindowRecord) -> dict[str, Callable[..., Any]]:
        functions: dict[str, Callable[..., Any]] = {}
        if record.js_api is not None:
            for cls in reversed(record.js_api.__class__.mro()):
                if cls is object:
                    continue
                names = cls.__dict__
                for name in names:
                    if name.startswith("_"):
                        continue
                    value = getattr(record.js_api, name)
                    if callable(value):
                        functions[name] = value
        functions.update(record.exposed_functions)
        return functions

    def list_exposed_apis(self, window_id: str | None = None) -> list[dict[str, Any]]:
        record = self._record(window_id)
        return [
            {"name": name, "params": _callable_params(func)}
            for name, func in self._api_functions(record).items()
        ]

    def call_exposed_api(self, window_id: str | None, name: str, args: list[Any]) -> dict[str, Any]:
        try:
            record = self._record(window_id)
            functions = self._api_functions(record)
            if name not in functions:
                raise KeyError(f"Unknown exposed API {name}")
            return {"ok": True, "result": functions[name](*args)}
        except Exception as exc:
            return {"ok": False, "error": _error(exc)}
