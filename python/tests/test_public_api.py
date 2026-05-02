import pywebview_devtools


def reset_enable_result(monkeypatch):
    monkeypatch.setattr(pywebview_devtools, "_ENABLE_RESULT", None)


def test_remote_debugging_port_uses_env(monkeypatch):
    monkeypatch.setenv("PYWEBVIEW_REMOTE_DEBUGGING_PORT", "9333")

    assert pywebview_devtools.remote_debugging_port() == 9333


def test_remote_debugging_port_defaults_to_none(monkeypatch):
    monkeypatch.delenv("PYWEBVIEW_REMOTE_DEBUGGING_PORT", raising=False)

    assert pywebview_devtools.remote_debugging_port() is None


def test_enable_is_idempotent(monkeypatch):
    reset_enable_result(monkeypatch)
    monkeypatch.setenv("PYWEBVIEW_DEVTOOLS", "0")

    first = pywebview_devtools.enable()
    second = pywebview_devtools.enable()

    assert first.enabled is False
    assert second.enabled is False
    assert first is second
