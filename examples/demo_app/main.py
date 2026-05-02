from __future__ import annotations

import os
from pathlib import Path

import pywebview_devtools
import webview


class Api:
    def __init__(self) -> None:
        self.window = None

    def greet(self, name: str) -> dict:
        return {"message": f"Hello, {name}", "source": "python"}

    def fail(self) -> None:
        raise RuntimeError("Intentional demo failure")

    def open_dialog(self):
        if self.window is None:
            return None
        return self.window.create_file_dialog(webview.FileDialog.OPEN)


def main() -> None:
    os.environ.setdefault("PYWEBVIEW_DEVTOOLS", "1")
    pywebview_devtools.enable()

    remote_port = pywebview_devtools.remote_debugging_port()
    if remote_port:
        webview.settings["REMOTE_DEBUGGING_PORT"] = remote_port

    api = Api()
    index = Path(__file__).parent / "assets" / "index.html"
    window = webview.create_window(
        "pywebview DevTools Demo",
        str(index),
        js_api=api,
        width=900,
        height=640,
    )
    api.window = window
    webview.start(debug=True)


if __name__ == "__main__":
    main()
