from pywebview_devtools.patching import patch_webview
from pywebview_devtools.registry import DevtoolsRegistry


class FakeWindow:
    uid = "w1"

    def __init__(self, title):
        self.title = title
        self.exposed = []

    def expose(self, *functions):
        self.exposed.extend(functions)
        return "exposed"


class FakeWebview:
    def create_window(self, title, url=None, html=None, js_api=None, **kwargs):
        self.last_create = (title, url, html, js_api, kwargs)
        return FakeWindow(title)


class FakeApi:
    def greet(self):
        return "hello"


def test_patch_webview_registers_created_window():
    fake = FakeWebview()
    registry = DevtoolsRegistry()

    patch_webview(fake, registry)
    fake.create_window("Demo", "http://localhost", js_api=object(), width=640)

    windows = registry.list_windows()
    assert len(windows) == 1
    assert windows[0]["windowId"] == "w1"
    assert windows[0]["title"] == "Demo"


def test_patch_webview_registers_exposed_functions():
    fake = FakeWebview()
    registry = DevtoolsRegistry()

    patch_webview(fake, registry)
    window = fake.create_window("Demo")

    def ping():
        return "pong"

    assert window.expose(ping) == "exposed"
    assert registry.list_exposed_apis("w1") == [{"name": "ping", "params": []}]


def test_patch_webview_reads_positional_js_api_after_html():
    fake = FakeWebview()
    registry = DevtoolsRegistry()
    api = FakeApi()

    patch_webview(fake, registry)
    fake.create_window("Demo", "http://localhost", "<html>", api)

    assert registry.list_exposed_apis("w1") == [{"name": "greet", "params": []}]
