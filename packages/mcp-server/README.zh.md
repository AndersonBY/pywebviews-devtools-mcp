# pywebview DevTools MCP

简体中文 | [English](./README.md)

`pywebview-devtools-mcp` 让 MCP 客户端可以检查和自动化调试使用 edgechromium/WebView2 渲染器的 Windows pywebview 桌面应用。

这个包提供 Node.js MCP server。若要使用 pywebview 原生操作，请把 Python helper package `pywebview-devtools` 安装到应用所在的同一个 Python 环境中。

## 环境要求

- Windows，并且系统中可用 WebView2。
- 使用 `edgechromium` 渲染器的 pywebview 应用。
- Node.js 20.19 或更新版本。
- 可选的原生 helper 需要 Python 3.10 或更新版本。

## MCP 配置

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

大多数 pywebview 应用还需要配置启动模式或附加模式，这样 MCP server 才能连接到 WebView2 DevTools endpoint。

## 启动模式

如果希望 MCP server 负责启动应用进程，请使用 `--app-command`。这是同时调试页面和原生能力最方便的模式。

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

也可以传入工作目录和应用环境变量：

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

## 附加模式

如果应用已经暴露了 WebView2 remote debugging endpoint，可以使用 `--browser-url`：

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

也可以通过 `--ws-endpoint` 直接附加到 CDP websocket。

如果附加模式下也要使用原生工具，正在运行的应用必须已经启用 Python helper，并且 MCP server 需要拿到 `--helper-url` 和 `--helper-token`。

## Python Helper

把 helper 安装到 pywebview 应用所在的同一个 Python 环境中：

```powershell
pip install pywebview-devtools
```

在创建 pywebview 窗口之前启用：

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

## 安全说明

这个 server 会把页面内容、console 消息、network 元数据、截图和 pywebview helper 原生操作暴露给 MCP 客户端。只应和可信的客户端、可信的应用一起使用。

Python helper 监听本地 HTTP endpoint，并要求 Bearer token。请把 helper token 当成敏感信息处理。
