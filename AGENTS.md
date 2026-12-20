# pywebview-devtools-mcp Agent Map

MCP server and native Python helper for inspecting and automating Windows `pywebview` (WebView2 / edgechromium) applications.

## Repository Layout
- `packages/mcp-server/`: TypeScript MCP server (`@modelcontextprotocol/sdk`, `puppeteer-core`, `zod`) exposing WebView2 CDP and native helper tools.
- `python/pywebview_devtools/`: Native Python helper package (`registry.py`, `server.py`, `dialogs.py`, `events.py`, `security.py`, `config.py`).
- `python/tests/`: Pytest suite for helper RPC server, window registry, dialog mocking, and security.
- `docs/tool-reference.md`: Canonical MCP tool reference.

## Engineering Rules
- Keep `python/pywebview_devtools/registry.py` strictly typed with `TypedDict` / `dataclass` / `Protocol` contracts — avoid `Any` and broad silent `except Exception` blocks.
- Keep TypeScript strict (`tsAny = 0`, `npm run typecheck`) and validate all MCP tool inputs via `zod`.
- Preserve Bearer-token auth on helper HTTP/RPC endpoints; never log or commit tokens.
- Keep `README.md` and `README.zh.md` synchronized when public tool behavior changes.

## Commands
- TypeScript build & test: `npm run build` / `npm run typecheck` / `npm test`
- Python test & lint: `cd python && uv run pytest && uv run ruff check . && uv run ty check`
