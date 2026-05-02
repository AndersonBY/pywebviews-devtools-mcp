from pywebview_devtools.registry import DevtoolsRegistry


class FakeWindow:
    def __init__(self):
        self.uid = "w1"
        self.title = "Demo"
        self.width = 800
        self.height = 600
        self.x = 10
        self.y = 20
        self.visible = True
        self.current_url = "http://localhost"
        self.resized_to = None

    def get_current_url(self):
        return self.current_url

    def resize(self, width, height):
        self.resized_to = (width, height)

    def dangerous(self):
        return "no"


class Api:
    def greet(self, name):
        return f"hello {name}"

    def fail(self):
        raise RuntimeError("boom")


class WindowWithoutUid:
    title = "Generated"


class BaseApi:
    def inherited(self, value):
        return f"inherited {value}"


class ChildApi(BaseApi):
    pass


def test_register_window_and_list_state():
    registry = DevtoolsRegistry()
    window = FakeWindow()

    registry.register_window(window, js_api=Api(), options={"title": "Demo"})

    windows = registry.list_windows()
    assert windows[0]["windowId"] == "w1"
    assert windows[0]["title"] == "Demo"
    assert windows[0]["url"] == "http://localhost"


def test_get_window_state_without_id_uses_selected_generated_id():
    registry = DevtoolsRegistry()

    window_id = registry.register_window(WindowWithoutUid())

    state = registry.get_window_state()
    assert state["windowId"] == window_id
    assert state["selected"] is True


def test_safe_window_method_dispatch():
    registry = DevtoolsRegistry()
    window = FakeWindow()
    registry.register_window(window)

    result = registry.call_window_method("w1", "resize", {"width": 320, "height": 240})

    assert result == {"ok": True, "result": None}
    assert window.resized_to == (320, 240)


def test_rejects_non_whitelisted_window_method():
    registry = DevtoolsRegistry()
    registry.register_window(FakeWindow())

    result = registry.call_window_method("w1", "dangerous", {})

    assert result["ok"] is False
    assert "not allowed" in result["error"]["message"]


def test_lists_and_calls_exposed_api():
    registry = DevtoolsRegistry()
    registry.register_window(FakeWindow(), js_api=Api())

    apis = registry.list_exposed_apis("w1")
    assert apis == [{"name": "greet", "params": ["name"]}, {"name": "fail", "params": []}]

    result = registry.call_exposed_api("w1", "greet", ["Ada"])
    assert result == {"ok": True, "result": "hello Ada"}


def test_inherited_exposed_api_is_listed_and_callable():
    registry = DevtoolsRegistry()
    registry.register_window(FakeWindow(), js_api=ChildApi())

    apis = registry.list_exposed_apis("w1")
    assert apis == [{"name": "inherited", "params": ["value"]}]

    result = registry.call_exposed_api("w1", "inherited", ["method"])
    assert result == {"ok": True, "result": "inherited method"}


def test_exposed_api_exception_is_serialized():
    registry = DevtoolsRegistry()
    registry.register_window(FakeWindow(), js_api=Api())

    result = registry.call_exposed_api("w1", "fail", [])

    assert result["ok"] is False
    assert result["error"]["name"] == "RuntimeError"
    assert result["error"]["message"] == "boom"
