# pywebview DevTools MCP

[简体中文](./README.zh.md) | English

`pywebview-devtools-mcp` lets MCP clients inspect and automate Windows pywebview apps that use the edgechromium/WebView2 renderer.

## Tool Reference

See [docs/tool-reference.md](./docs/tool-reference.md) for the current MVP tool list.

## Requirements

- Windows with WebView2 available.
- A pywebview app using the `edgechromium` renderer.
- Node.js 20.19 or newer for the MCP server.
- Python 3.10 or newer for the optional native pywebview helper.

The MVP scope is Windows pywebview with edgechromium/WebView2. Other pywebview renderers and non-Windows platforms are deferred.

## Getting Started

Add the MCP server to your MCP client configuration:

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

## Full Native Debugging

Native tools use the Python helper package. Install it in the same Python environment as your pywebview app:

```powershell
pip install pywebview-devtools
```

Enable the helper before creating pywebview windows, and set the pywebview remote debugging port when the MCP server provides one:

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

`pywebview_devtools.enable()` starts the helper only when `PYWEBVIEW_DEVTOOLS` is enabled. Launch mode sets this automatically. For manual attach mode, set `PYWEBVIEW_DEVTOOLS=1` before starting the app and provide `PYWEBVIEW_DEVTOOLS_HOST`, `PYWEBVIEW_DEVTOOLS_PORT`, and `PYWEBVIEW_DEVTOOLS_TOKEN` if you need stable helper connection details.

When the MCP server launches your app with `--app-command`, it injects:

- `PYWEBVIEW_REMOTE_DEBUGGING_PORT`
- `PYWEBVIEW_DEVTOOLS`
- `PYWEBVIEW_DEVTOOLS_HOST`
- `PYWEBVIEW_DEVTOOLS_PORT`
- `PYWEBVIEW_DEVTOOLS_TOKEN`

The helper binds a local HTTP server and requires a Bearer token for native operations.

## Launch A pywebview App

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

After connecting, ask your MCP client:

```text
Run pywebview_status, list pages, take a snapshot, and tell me what controls are visible.
```

You can pass a working directory and app environment variables when needed:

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

## Attach To An Existing App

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

You can also attach directly to a CDP websocket:

```json
{
  "mcpServers": {
    "pywebview-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "pywebview-devtools-mcp@latest",
        "--ws-endpoint",
        "ws://127.0.0.1:9222/devtools/browser/<id>"
      ]
    }
  }
}
```

For native tools in attach mode, the running app must have the helper enabled and you must pass its helper URL and token:

```json
{
  "mcpServers": {
    "pywebview-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "pywebview-devtools-mcp@latest",
        "--browser-url",
        "http://127.0.0.1:9222",
        "--helper-url",
        "http://127.0.0.1:8765",
        "--helper-token",
        "replace-with-helper-token"
      ]
    }
  }
}
```

`--browser-url` and `--ws-endpoint` are mutually exclusive.

## Dialog Mocking

`pywebview_set_dialog_response` can set the next native dialog result. The response can be an array of values, or `null` to cancel.

Dialog mocking is opt-in. Set this in the app environment before enabling the helper:

```powershell
$env:PYWEBVIEW_DEVTOOLS_ALLOW_DIALOG_MOCK = "1"
```

In launch mode, pass it with `--app-env`:

```json
{
  "mcpServers": {
    "pywebview-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "pywebview-devtools-mcp@latest",
        "--app-command",
        "python examples/demo_app/main.py",
        "--app-env",
        "PYWEBVIEW_DEVTOOLS_ALLOW_DIALOG_MOCK=1"
      ]
    }
  }
}
```

## Configuration Options

- `--app-command <command>`: launch a pywebview app before using tools.
- `--app-cwd <path>`: working directory for `--app-command`.
- `--app-env KEY=VALUE`: environment variable for the launched app. Repeat for multiple values.
- `--remote-debugging-port <port>`: use a specific WebView2 remote debugging port when launching.
- `--browser-url <url>`: attach to an existing CDP HTTP endpoint, such as `http://127.0.0.1:9222`.
- `--ws-endpoint <url>`: attach to an existing CDP websocket endpoint.
- `--helper-url <url>`: attach to an existing Python helper HTTP endpoint.
- `--helper-token <token>`: Bearer token for `--helper-url`.
- `--helper` / `--no-helper`: enable or disable helper environment injection in launch mode.
- `--category-native <boolean>`: parsed and reserved for native tool category filtering.
- `--category-network <boolean>`: parsed and reserved for network tool category filtering.
- `--category-emulation <boolean>`: parsed and reserved for emulation tool category filtering.
- `--category-performance <boolean>`: reserved; performance tools are not implemented in this MVP.
- `--log-file <path>`: parsed and reserved for future file logging.
- `--slim`: parsed and reserved for future slim tool registration.
- `--help`: print CLI help.

## Tools Summary

- Status: connection and capability checks.
- Page tools: page selection, JavaScript evaluation, screenshots, snapshots, console logs, network logs, and basic input automation.
- Native tools: pywebview window state and method calls, file dialogs, exposed Python APIs, helper events, helper logs, and dialog response mocking.

## Distribution

The public install commands in this README depend on registry publishing:

- `npx -y pywebview-devtools-mcp@latest` requires publishing the MCP server package to npm.
- `pip install pywebview-devtools` requires publishing the Python helper package to PyPI.

Before publishing, local development and trial use can still run from this repository:

- Node side: build the workspace and run the local bin, or use `npm pack` to install from a local tarball.
- Python side: install the helper with `pip install -e ./python` or `pip install ./python`.

Before an official release, package metadata, README/License packaging, versioning, release automation, and basic CI checks should be finalized. The `@latest` and plain `pip install` examples describe the intended published workflow; they do not mean the packages have already been published.

## Security Notes

This server exposes page content, console messages, network metadata, screenshots, and native pywebview helper operations to MCP clients. Only use it with clients and applications you trust.

The helper listens on a local HTTP endpoint and requires a Bearer token. Treat the helper token as sensitive. Avoid enabling the helper in production builds unless you have a deliberate debugging workflow.

## Current Limits

- The server does not launch Chrome automatically; it launches pywebview apps only when `--app-command` is provided.
- The MVP does not include Lighthouse, performance tracing, heap snapshots, page navigation, page creation, page closing, drag, or file upload tools.
- Page automation depends on WebView2 remote debugging being enabled and reachable.
