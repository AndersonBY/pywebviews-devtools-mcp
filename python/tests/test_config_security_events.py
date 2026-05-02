from pywebview_devtools.config import HelperConfig
from pywebview_devtools.events import RingBuffer
from pywebview_devtools.security import require_token


def test_config_reads_env(monkeypatch):
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS_HOST", "127.0.0.1")
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS_PORT", "9123")
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS_TOKEN", "secret")
    monkeypatch.setenv("PYWEBVIEW_REMOTE_DEBUGGING_PORT", "9222")

    config = HelperConfig.from_env()

    assert config.host == "127.0.0.1"
    assert config.port == 9123
    assert config.token == "secret"
    assert config.remote_debugging_port == 9222


def test_config_defaults(monkeypatch):
    for key in [
        "PYWEBVIEW_DEVTOOLS_HOST",
        "PYWEBVIEW_DEVTOOLS_PORT",
        "PYWEBVIEW_DEVTOOLS_TOKEN",
        "PYWEBVIEW_REMOTE_DEBUGGING_PORT",
        "PYWEBVIEW_DEVTOOLS_ALLOW_DIALOG_MOCK",
    ]:
        monkeypatch.delenv(key, raising=False)

    config = HelperConfig.from_env()

    assert config.host == "127.0.0.1"
    assert config.port == 0
    assert len(config.token) >= 32
    assert config.remote_debugging_port is None
    assert config.allow_dialog_mock is False


def test_config_generated_token_is_stable(monkeypatch):
    monkeypatch.delenv("PYWEBVIEW_DEVTOOLS_TOKEN", raising=False)

    first = HelperConfig.from_env()
    second = HelperConfig.from_env()

    assert first.token == second.token


def test_config_reads_allow_dialog_mock(monkeypatch):
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS_ALLOW_DIALOG_MOCK", "true")

    config = HelperConfig.from_env()

    assert config.allow_dialog_mock is True


def test_require_token_accepts_matching_token():
    require_token("Bearer abc", "abc")


def test_require_token_rejects_missing_token():
    try:
        require_token(None, "abc")
    except PermissionError as exc:
        assert "Missing Authorization" in str(exc)
    else:
        raise AssertionError("expected PermissionError")


def test_require_token_rejects_wrong_token():
    try:
        require_token("Bearer wrong", "abc")
    except PermissionError as exc:
        assert "Invalid Authorization" in str(exc)
    else:
        raise AssertionError("expected PermissionError")


def test_ring_buffer_paginates_newest_items():
    buffer = RingBuffer(limit=3)
    for index in range(5):
        buffer.append({"index": index})

    page = buffer.page(offset=0, limit=2)

    assert page["total"] == 3
    assert page["items"] == [{"index": 2}, {"index": 3}]
    assert page["nextOffset"] == 2
