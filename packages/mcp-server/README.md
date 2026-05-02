# pywebview DevTools MCP

[简体中文](./README.zh.md) | English

`pywebview-devtools-mcp` lets MCP clients inspect and automate Windows pywebview apps that use the edgechromium/WebView2 renderer.

This package provides the Node.js MCP server. For native pywebview operations, install the Python helper package `pywebview-devtools` in the same Python environment as your app.

## Requirements

- Windows with WebView2 available.
- A pywebview app using the `edgechromium` renderer.
- Node.js 20.19 or newer.
- Python 3.10 or newer for the optional native helper.

## MCP Configuration

```json
{
  "mcpServers": {
    "pywebview-devtools": {
      "command": "npx",
      "args": ["-y", "pywebview-devtools-mcp@latest"]
    }
  }
}
```

Most pywebview apps also need either launch mode or attach mode configured so the server can reach the WebView2 DevTools endpoint.

## Launch Mode

Use `--app-command` when you want the MCP server to start the app process. This is the easiest mode for full page and native debugging.

```json
{
  "mcpServers": {
    "pywebview-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "pywebview-devtools-mcp@latest",
        "--app-command",
        "python examples/demo_app/main.py"
      ]
    }
  }
}
```

You can also pass a working directory and app environment variables:

```json
{
  "mcpServers": {
    "pywebview-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "pywebview-devtools-mcp@latest",
        "--app-command",
        "python main.py",
        "--app-cwd",
        "E:\\Projects\\my-pywebview-app",
        "--app-env",
        "APP_ENV=development"
      ]
    }
  }
}
```

## Attach Mode

Use `--browser-url` when your app already exposes a WebView2 remote debugging endpoint:

```json
{
  "mcpServers": {
    "pywebview-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "pywebview-devtools-mcp@latest",
        "--browser-url",
        "http://127.0.0.1:9222"
      ]
    }
  }
}
```

You can also attach directly to a CDP websocket with `--ws-endpoint`.

For native tools in attach mode, the running app must have the Python helper enabled and the MCP server must receive `--helper-url` and `--helper-token`.

## Python Helper

Install the helper in the same Python environment as your pywebview app:

```powershell
pip install pywebview-devtools
```

Enable it before creating pywebview windows:

```python
import pywebview_devtools
import webview

pywebview_devtools.enable()

remote_port = pywebview_devtools.remote_debugging_port()
if remote_port:
    webview.settings["REMOTE_DEBUGGING_PORT"] = remote_port

window = webview.create_window("Demo", "https://example.com")
webview.start(debug=True)
```

## Security

This server exposes page content, console messages, network metadata, screenshots, and native pywebview helper operations to MCP clients. Only use it with clients and applications you trust.

The Python helper listens on a local HTTP endpoint and requires a Bearer token. Treat the helper token as sensitive.
