from __future__ import annotations

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from threading import Thread
from typing import Any

from .config import HelperConfig
from .dialogs import DialogMocker
from .events import RingBuffer
from .registry import DevtoolsRegistry
from .security import require_token


class HelperServer:
    def __init__(
        self,
        config: HelperConfig,
        registry: DevtoolsRegistry,
        events: RingBuffer | None = None,
        logs: RingBuffer | None = None,
    ) -> None:
        self.config = config
        self.registry = registry
        self.events = events or RingBuffer()
        self.logs = logs or RingBuffer()
        self.dialogs = DialogMocker(config.allow_dialog_mock)
        self._httpd: ThreadingHTTPServer | None = None
        self._thread: Thread | None = None
        self.url: str | None = None

    def start(self) -> None:
        server_ref = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, format: str, *args: Any) -> None:
                server_ref.logs.append({"level": "http", "message": format % args})

            def _write(self, code: int, payload: dict[str, Any]) -> None:
                data = json.dumps(payload).encode("utf-8")
                self.send_response(code)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def _bad_request(self, message: str) -> None:
                self._write(400, {"ok": False, "error": {"name": "BadRequest", "message": message}})

            def _authorize(self) -> bool:
                try:
                    require_token(self.headers.get("Authorization"), server_ref.config.token)
                    return True
                except PermissionError as exc:
                    self._write(401, {"ok": False, "error": {"name": "PermissionError", "message": str(exc)}})
                    return False

            def do_GET(self) -> None:
                if not self._authorize():
                    return
                if self.path == "/status":
                    self._write(
                        200,
                        {
                            "ok": True,
                            "remoteDebuggingPort": server_ref.config.remote_debugging_port,
                            "windows": len(server_ref.registry.list_windows()),
                            "capabilities": {
                                "nativeWindows": True,
                                "nativeDialogs": True,
                                "exposedPythonApis": True,
                            },
                        },
                    )
                    return
                self._write(404, {"ok": False, "error": {"name": "NotFound", "message": self.path}})

            def do_POST(self) -> None:
                if not self._authorize():
                    return
                if self.path != "/rpc":
                    self._write(404, {"ok": False, "error": {"name": "NotFound", "message": self.path}})
                    return

                try:
                    length = int(self.headers.get("Content-Length", "0"))
                except ValueError:
                    self._bad_request("Invalid Content-Length")
                    return
                if length < 0:
                    self._bad_request("Invalid Content-Length")
                    return

                try:
                    body = json.loads(self.rfile.read(length) or b"{}")
                except json.JSONDecodeError as exc:
                    self._bad_request(f"Malformed JSON: {exc.msg}")
                    return

                if not isinstance(body, dict):
                    self._bad_request("JSON body must be an object")
                    return

                method = body.get("method")
                if not isinstance(method, str):
                    self._bad_request("method must be a string")
                    return

                params = body.get("params", {})
                if not isinstance(params, dict):
                    self._bad_request("params must be an object")
                    return

                try:
                    result = server_ref.dispatch(method, params)
                except (KeyError, TypeError) as exc:
                    self._bad_request(f"Missing required RPC parameter: {exc}")
                    return
                self._write(200, result)

        self._httpd = ThreadingHTTPServer((self.config.host, self.config.port), Handler)
        host, port = self._httpd.server_address[:2]
        self.url = f"http://{host}:{port}"
        self._thread = Thread(target=self._httpd.serve_forever, daemon=True)
        self._thread.start()

    def stop(self) -> None:
        if self._httpd:
            self._httpd.shutdown()
            self._httpd.server_close()
        if self._thread:
            self._thread.join(timeout=2)

    def dispatch(self, method: str, params: dict[str, Any]) -> dict[str, Any]:
        if method == "list_windows":
            return {"ok": True, "windows": self.registry.list_windows()}
        if method == "select_window":
            return self.registry.select_window(params["windowId"])
        if method == "get_window_state":
            return {"ok": True, "state": self.registry.get_window_state(params.get("windowId"))}
        if method == "call_window_method":
            return self.registry.call_window_method(
                params.get("windowId"),
                params["methodName"],
                params.get("args") or {},
            )
        if method == "list_exposed_apis":
            return {"ok": True, "apis": self.registry.list_exposed_apis(params.get("windowId"))}
        if method == "call_exposed_api":
            return self.registry.call_exposed_api(
                params.get("windowId"),
                params["name"],
                params.get("args") or [],
            )
        if method == "set_dialog_response":
            return self.dialogs.set_response(params.get("response"))
        if method == "create_file_dialog":
            has_mock, mocked = self.dialogs.consume_queued()
            if has_mock:
                return {"ok": True, "result": mocked}
            return self.registry.call_window_method(
                params.get("windowId"),
                "create_file_dialog",
                {
                    "dialog_type": params.get("dialogType", 10),
                    "directory": params.get("directory", ""),
                    "allow_multiple": params.get("allowMultiple", False),
                    "save_filename": params.get("saveFilename", ""),
                    "file_types": params.get("fileTypes", []),
                },
            )
        if method == "get_events":
            return {"ok": True, **self.events.page(params.get("offset", 0), params.get("limit", 50))}
        if method == "get_logs":
            return {"ok": True, **self.logs.page(params.get("offset", 0), params.get("limit", 50))}
        return {"ok": False, "error": {"name": "NotFound", "message": f"Unknown RPC method {method}"}}
