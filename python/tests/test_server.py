from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import json
from urllib.parse import urlparse

import pywebview_devtools
from pywebview_devtools.config import HelperConfig
from pywebview_devtools.events import RingBuffer
from pywebview_devtools.registry import DevtoolsRegistry
from pywebview_devtools.server import HelperServer


class FakeWindow:
    uid = "main"
    title = "Main Window"
    width = 800
    height = 600
    x = 10
    y = 20

    def __init__(self):
        self.resizes = []
        self.file_dialog_calls = []

    def get_current_url(self):
        return "https://example.test"

    def resize(self, width, height):
        self.resizes.append((width, height))
        self.width = width
        self.height = height
        return "resized"

    def create_file_dialog(self, dialog_type, directory, allow_multiple, save_filename, file_types):
        self.file_dialog_calls.append((dialog_type, directory, allow_multiple, save_filename, file_types))
        return ["real-file.txt"]


class FakeApi:
    def greet(self, name):
        return f"hello {name}"


def exposed_sum(left, right):
    return left + right


def post_json(url, token, body):
    request = Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
    )
    with urlopen(request, timeout=2) as response:
        return json.loads(response.read().decode("utf-8"))


def post_raw(url, token, body, headers=None):
    request_headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    if headers:
        request_headers.update(headers)
    request = Request(
        url,
        data=body,
        method="POST",
        headers=request_headers,
    )
    with urlopen(request, timeout=2) as response:
        return json.loads(response.read().decode("utf-8"))


def assert_bad_rpc_request(url, token, body, message, headers=None):
    try:
        post_raw(url, token, body, headers=headers)
    except HTTPError as exc:
        assert exc.code == 400
        data = json.loads(exc.read().decode("utf-8"))
    else:
        raise AssertionError("expected HTTP 400")

    assert data["ok"] is False
    assert data["error"]["name"] == "BadRequest"
    assert message in data["error"]["message"]


def get_json(url, token):
    request = Request(
        url,
        method="GET",
        headers={"Authorization": f"Bearer {token}"},
    )
    with urlopen(request, timeout=2) as response:
        return json.loads(response.read().decode("utf-8"))


def test_status_requires_auth():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        request = Request(f"{server.url}/status", method="GET")
        try:
            urlopen(request, timeout=2)
        except HTTPError as exc:
            assert exc.code == 401
        else:
            raise AssertionError("expected HTTP 401")
    finally:
        server.stop()


def test_port_zero_binds_actual_port_and_stop_closes_server():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()

    assert server.url is not None
    parsed = urlparse(server.url)
    assert parsed.hostname == "127.0.0.1"
    assert parsed.port is not None
    assert parsed.port != 0

    server.stop()

    request = Request(
        f"{server.url}/status",
        method="GET",
        headers={"Authorization": "Bearer secret"},
    )
    try:
        urlopen(request, timeout=2)
    except (URLError, OSError, TimeoutError):
        pass
    else:
        raise AssertionError("expected stopped server to reject requests")


def test_status_returns_capabilities():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    registry = DevtoolsRegistry()
    registry.register_window(FakeWindow())
    server = HelperServer(config, registry)
    server.start()
    try:
        data = get_json(f"{server.url}/status", "secret")
        assert data == {
            "ok": True,
            "remoteDebuggingPort": 9222,
            "windows": 1,
            "capabilities": {
                "nativeWindows": True,
                "nativeDialogs": True,
                "exposedPythonApis": True,
            },
        }
    finally:
        server.stop()


def test_rpc_requires_auth():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        request = Request(
            f"{server.url}/rpc",
            data=json.dumps({"method": "list_windows", "params": {}}).encode("utf-8"),
            method="POST",
            headers={"Content-Type": "application/json"},
        )
        try:
            urlopen(request, timeout=2)
        except HTTPError as exc:
            assert exc.code == 401
        else:
            raise AssertionError("expected HTTP 401")
    finally:
        server.stop()


def test_rpc_list_windows():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    registry = DevtoolsRegistry()
    server = HelperServer(config, registry)
    server.start()
    try:
        data = post_json(f"{server.url}/rpc", "secret", {"method": "list_windows", "params": {}})
        assert data == {"ok": True, "windows": []}
    finally:
        server.stop()


def test_unknown_rpc_method_returns_error():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        data = post_json(f"{server.url}/rpc", "secret", {"method": "missing_method", "params": {}})
        assert data == {
            "ok": False,
            "error": {"name": "NotFound", "message": "Unknown RPC method missing_method"},
        }
    finally:
        server.stop()


def test_rpc_malformed_json_returns_bad_request():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        assert_bad_rpc_request(f"{server.url}/rpc", "secret", b"{not-json", "Malformed JSON")
    finally:
        server.stop()


def test_rpc_invalid_content_length_returns_bad_request():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        assert_bad_rpc_request(
            f"{server.url}/rpc",
            "secret",
            b"{}",
            "Invalid Content-Length",
            headers={"Content-Length": "not-a-number"},
        )
    finally:
        server.stop()


def test_rpc_non_object_json_returns_bad_request():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        assert_bad_rpc_request(f"{server.url}/rpc", "secret", b"[]", "JSON body must be an object")
    finally:
        server.stop()


def test_rpc_missing_method_returns_bad_request():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        assert_bad_rpc_request(f"{server.url}/rpc", "secret", b'{"params": {}}', "method must be a string")
    finally:
        server.stop()


def test_rpc_non_object_params_returns_bad_request():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        assert_bad_rpc_request(
            f"{server.url}/rpc",
            "secret",
            b'{"method": "list_windows", "params": []}',
            "params must be an object",
        )
    finally:
        server.stop()


def test_rpc_missing_required_params_returns_bad_request():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    server = HelperServer(config, DevtoolsRegistry())
    server.start()
    try:
        assert_bad_rpc_request(
            f"{server.url}/rpc",
            "secret",
            b'{"method": "select_window", "params": {}}',
            "Missing required RPC parameter",
        )
    finally:
        server.stop()


def test_rpc_window_methods_and_exposed_apis():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    registry = DevtoolsRegistry()
    first = FakeWindow()
    second = FakeWindow()
    second.uid = "secondary"
    second.title = "Secondary Window"
    first_id = registry.register_window(first, js_api=FakeApi())
    second_id = registry.register_window(second)
    registry.register_exposed_functions(first, (exposed_sum,))
    server = HelperServer(config, registry)
    server.start()
    try:
        selected = post_json(
            f"{server.url}/rpc",
            "secret",
            {"method": "select_window", "params": {"windowId": second_id}},
        )
        assert selected == {"ok": True, "windowId": second_id}

        state = post_json(
            f"{server.url}/rpc",
            "secret",
            {"method": "get_window_state", "params": {"windowId": first_id}},
        )
        assert state["ok"] is True
        assert state["state"]["windowId"] == first_id
        assert state["state"]["title"] == "Main Window"
        assert state["state"]["url"] == "https://example.test"
        assert state["state"]["selected"] is False
        assert {"name": "greet", "params": ["name"]} in state["state"]["exposedApis"]
        assert {"name": "exposed_sum", "params": ["left", "right"]} in state["state"]["exposedApis"]

        resized = post_json(
            f"{server.url}/rpc",
            "secret",
            {
                "method": "call_window_method",
                "params": {
                    "windowId": first_id,
                    "methodName": "resize",
                    "args": {"width": 1024, "height": 768},
                },
            },
        )
        assert resized == {"ok": True, "result": "resized"}
        assert first.resizes == [(1024, 768)]

        apis = post_json(
            f"{server.url}/rpc",
            "secret",
            {"method": "list_exposed_apis", "params": {"windowId": first_id}},
        )
        assert apis["ok"] is True
        assert {"name": "greet", "params": ["name"]} in apis["apis"]
        assert {"name": "exposed_sum", "params": ["left", "right"]} in apis["apis"]

        api_result = post_json(
            f"{server.url}/rpc",
            "secret",
            {"method": "call_exposed_api", "params": {"windowId": first_id, "name": "greet", "args": ["Ada"]}},
        )
        assert api_result == {"ok": True, "result": "hello Ada"}

        exposed_result = post_json(
            f"{server.url}/rpc",
            "secret",
            {"method": "call_exposed_api", "params": {"windowId": first_id, "name": "exposed_sum", "args": [2, 3]}},
        )
        assert exposed_result == {"ok": True, "result": 5}
    finally:
        server.stop()


def test_rpc_get_events_and_logs():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, False)
    events = RingBuffer()
    logs = RingBuffer()
    events.append({"type": "loaded"})
    events.append({"type": "closed"})
    logs.append({"level": "info", "message": "ready"})
    server = HelperServer(config, DevtoolsRegistry(), events=events, logs=logs)
    server.start()
    try:
        event_page = post_json(
            f"{server.url}/rpc",
            "secret",
            {"method": "get_events", "params": {"offset": 1, "limit": 1}},
        )
        assert event_page == {
            "ok": True,
            "items": [{"type": "closed"}],
            "total": 2,
            "offset": 1,
            "limit": 1,
            "nextOffset": None,
        }

        log_page = post_json(
            f"{server.url}/rpc",
            "secret",
            {"method": "get_logs", "params": {"offset": 0, "limit": 50}},
        )
        assert log_page["ok"] is True
        assert log_page["items"][0] == {"level": "info", "message": "ready"}
        assert {"level": "http", "message": '"POST /rpc HTTP/1.1" 200 -'} in log_page["items"]
        assert log_page["total"] == len(log_page["items"])
        assert log_page["offset"] == 0
        assert log_page["limit"] == 50
        assert log_page["nextOffset"] is None
    finally:
        server.stop()


def test_rpc_create_file_dialog_returns_mocked_none_without_calling_window():
    config = HelperConfig("127.0.0.1", 0, "secret", 9222, True)
    registry = DevtoolsRegistry()
    window = FakeWindow()
    registry.register_window(window)
    server = HelperServer(config, registry)

    assert server.dispatch("set_dialog_response", {"response": None}) == {"ok": True}
    result = server.dispatch("create_file_dialog", {"windowId": "main"})

    assert result == {"ok": True, "result": None}
    assert window.file_dialog_calls == []


def test_enable_starts_server_with_configured_token(monkeypatch):
    monkeypatch.setattr(pywebview_devtools, "_ENABLE_RESULT", None)
    monkeypatch.setattr(pywebview_devtools, "_SERVER", None)
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS", "1")
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS_TOKEN", "configured-token")
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS_HOST", "127.0.0.1")
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS_PORT", "0")

    result = pywebview_devtools.enable()

    try:
        assert result.enabled is True
        assert result.helper_url
        assert result.token == "configured-token"
        assert get_json(f"{result.helper_url}/status", "configured-token")["ok"] is True
    finally:
        if pywebview_devtools._SERVER is not None:
            pywebview_devtools._SERVER.stop()
        monkeypatch.setattr(pywebview_devtools, "_SERVER", None)
        monkeypatch.setattr(pywebview_devtools, "_ENABLE_RESULT", None)
