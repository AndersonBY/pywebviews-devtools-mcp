from pywebview_devtools.dialogs import DialogMocker


def test_dialog_mocker_consumes_one_shot_response():
    mocker = DialogMocker(enabled=True)

    assert mocker.set_response(["C:/tmp/file.txt"]) == {"ok": True}
    assert mocker.consume() == ["C:/tmp/file.txt"]
    assert mocker.consume() is None


def test_dialog_mocker_consumes_queued_none_response():
    mocker = DialogMocker(enabled=True)

    assert mocker.set_response(None) == {"ok": True}
    assert mocker.consume() is None
    assert mocker.consume() is None


def test_disabled_dialog_mocker_rejects_set_response():
    result = DialogMocker(enabled=False).set_response(["C:/tmp/file.txt"])

    assert result["ok"] is False
    assert "disabled" in result["error"]["message"]
