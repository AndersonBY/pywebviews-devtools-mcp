# pywebview DevTools MCP

简体中文 | [English](./README.md)

`pywebview-devtools-mcp` 让 MCP 客户端可以检查和自动化调试使用 edgechromium/WebView2 渲染器的 Windows pywebview 桌面应用。

这个项目的目标不是把 pywebview 应用当成普通网页打开，而是在真实 pywebview 进程中连接 WebView2 DevTools，并通过可选的 Python helper 支持 pywebview 注入能力和原生操作，例如窗口状态、暴露给 JavaScript 的 Python API、文件选择对话框响应等。

## 工具参考

当前 MVP 工具列表见 [docs/tool-reference.md](./docs/tool-reference.md)。

## 环境要求

- Windows，并且系统中可用 WebView2。
- 使用 `edgechromium` 渲染器的 pywebview 应用。
- MCP server 需要 Node.js 20.19 或更新版本。
- 可选的原生 pywebview helper 需要 Python 3.10 或更新版本。

当前 MVP 范围是 Windows + pywebview + edgechromium/WebView2。其他 pywebview 渲染器和非 Windows 平台暂不包含在 MVP 内。

## 快速开始

把 MCP server 加到 MCP 客户端配置中：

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

## 完整原生调试

原生工具依赖 Python helper package。请把它安装到 pywebview 应用所在的同一个 Python 环境中：

```powershell
pip install pywebview-devtools
```

在创建 pywebview 窗口之前启用 helper，并在 MCP server 提供远程调试端口时设置 pywebview 的 remote debugging port：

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

`pywebview_devtools.enable()` 只会在 `PYWEBVIEW_DEVTOOLS` 启用时启动 helper。启动模式会自动设置这个环境变量。手动附加模式下，请在启动应用前设置 `PYWEBVIEW_DEVTOOLS=1`；如果需要稳定的 helper 连接信息，也可以提供 `PYWEBVIEW_DEVTOOLS_HOST`、`PYWEBVIEW_DEVTOOLS_PORT` 和 `PYWEBVIEW_DEVTOOLS_TOKEN`。

当 MCP server 使用 `--app-command` 启动你的应用时，会注入以下环境变量：

- `PYWEBVIEW_REMOTE_DEBUGGING_PORT`
- `PYWEBVIEW_DEVTOOLS`
- `PYWEBVIEW_DEVTOOLS_HOST`
- `PYWEBVIEW_DEVTOOLS_PORT`
- `PYWEBVIEW_DEVTOOLS_TOKEN`

helper 会绑定一个本地 HTTP server，并要求使用 Bearer token 执行原生操作。

## 启动 pywebview 应用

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

连接后可以让 MCP 客户端执行：

```text
Run pywebview_status, list pages, take a snapshot, and tell me what controls are visible.
```

需要时也可以传入工作目录和应用环境变量：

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

## 附加到已有应用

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

也可以直接附加到 CDP websocket：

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

如果附加模式下也要使用原生工具，正在运行的应用必须已经启用 helper，并且 MCP server 需要拿到 helper URL 和 token：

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

`--browser-url` 和 `--ws-endpoint` 不能同时使用。

## 模拟原生对话框

`pywebview_set_dialog_response` 可以设置下一次原生对话框的结果。响应值可以是数组，也可以是 `null`，表示取消。

对话框模拟默认关闭。请在启用 helper 之前设置：

```powershell
$env:PYWEBVIEW_DEVTOOLS_ALLOW_DIALOG_MOCK = "1"
```

启动模式下可以通过 `--app-env` 传入：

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

## 配置选项

- `--app-command <command>`：使用工具前先启动一个 pywebview 应用。
- `--app-cwd <path>`：`--app-command` 的工作目录。
- `--app-env KEY=VALUE`：传给启动应用的环境变量。可以重复传入多个值。
- `--remote-debugging-port <port>`：启动应用时指定 WebView2 remote debugging port。
- `--browser-url <url>`：附加到已有 CDP HTTP endpoint，例如 `http://127.0.0.1:9222`。
- `--ws-endpoint <url>`：附加到已有 CDP websocket endpoint。
- `--helper-url <url>`：附加到已有 Python helper HTTP endpoint。
- `--helper-token <token>`：`--helper-url` 使用的 Bearer token。
- `--helper` / `--no-helper`：启动模式下启用或禁用 helper 环境变量注入。
- `--category-native <boolean>`：已解析，预留给 native tool 分类过滤。
- `--category-network <boolean>`：已解析，预留给 network tool 分类过滤。
- `--category-emulation <boolean>`：已解析，预留给 emulation tool 分类过滤。
- `--category-performance <boolean>`：预留选项；MVP 尚未实现 performance 工具。
- `--log-file <path>`：已解析，预留给未来文件日志。
- `--slim`：已解析，预留给未来精简工具注册。
- `--help`：打印 CLI 帮助。

## 工具概览

- 状态工具：连接状态和能力检查。
- 页面工具：页面选择、JavaScript 执行、截图、快照、console log、network log 和基础输入自动化。
- 原生工具：pywebview 窗口状态和方法调用、文件对话框、暴露给 Python 的 API、helper events、helper logs 和对话框响应模拟。

## 正式分发

文档里的公开安装命令依赖 registry 发布：

- `npx -y pywebview-devtools-mcp@latest` 需要把 MCP server package 发布到 npm。
- `pip install pywebview-devtools` 需要把 Python helper package 发布到 PyPI。

在正式发布前，本地开发和试用不需要先发布：

- Node 侧可以在仓库内构建后直接运行本地 bin，或者用 `npm pack` 生成本地 tarball 再安装。
- Python 侧可以用 `pip install -e ./python` 或 `pip install ./python` 安装本地 helper。

正式发布前还应补齐 package metadata、README/License 打包策略、版本号、release 流程和基础 CI 校验。当前仓库里的 `@latest` / 普通 `pip install` 示例表示正式发布后的使用方式，不代表包已经发布。

## 安全说明

这个 server 会把页面内容、console 消息、network 元数据、截图和 pywebview helper 原生操作暴露给 MCP 客户端。只应和可信的客户端、可信的应用一起使用。

helper 监听本地 HTTP endpoint，并要求 Bearer token。请把 helper token 当成敏感信息处理。除非有明确的调试工作流，否则不要在生产构建中启用 helper。

## 当前限制

- server 不会自动启动 Chrome；只有提供 `--app-command` 时才会启动 pywebview 应用。
- MVP 尚未包含 Lighthouse、performance tracing、heap snapshot、页面导航、新建页面、关闭页面、拖拽或文件上传工具。
- 页面自动化依赖 WebView2 remote debugging 已启用且可连接。
