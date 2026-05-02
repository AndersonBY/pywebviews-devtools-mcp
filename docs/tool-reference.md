# Tool Reference

This is the concise MVP tool reference for `pywebview-devtools-mcp`.

## Status

### `pywebview_status`

Reports whether the app was launched, whether CDP is connected, whether the Python helper is connected, and which capability groups are available.

## Page Tools

These tools use the WebView2 Chrome DevTools Protocol endpoint.

### Pages

- `list_pages`: lists pages available through CDP and returns zero-based `pageId` values.
- `select_page`: selects a page by `pageId` for subsequent page tools.
- `resize_page`: resizes the selected page viewport with `width` and `height`.

### Evaluation And Capture

- `evaluate_script`: evaluates a JavaScript function source in the selected page context. The `function` string must evaluate to a function; optional `args` are passed to it.
- `take_screenshot`: captures the selected page. With `filePath`, returns `{ "filePath": "..." }`; without `filePath`, returns PNG bytes metadata and base64 data.
- `take_snapshot`: returns an accessibility-oriented list of interactive elements with `uid` values for input tools.

### Console

- `list_console_messages`: lists collected console messages from the selected page.
- `get_console_message`: returns one console message by `msgid`.

### Network

- `list_network_requests`: lists collected network requests from the selected page.
- `get_network_request`: returns one network request by `reqid`.

### Input

Input tools that target elements use `uid` values from the latest `take_snapshot`.

- `click`: clicks an element by `uid`; supports optional `dblClick`.
- `fill`: focuses an element by `uid`, selects existing content, and types `value`.
- `fill_form`: fills multiple `{ "uid": "...", "value": "..." }` entries.
- `hover`: hovers an element by `uid`.
- `press_key`: presses a keyboard key in the selected page.
- `type_text`: types text into the selected page; supports optional `submitKey`.
- `wait_for`: waits until any requested text appears in `document.body.innerText`; supports optional `timeout` in milliseconds.

## Native Tools

These tools require the Python helper. In launch mode, add `import pywebview_devtools; pywebview_devtools.enable()` before creating windows. In manual attach mode, start the app with `PYWEBVIEW_DEVTOOLS=1` so `pywebview_devtools.enable()` runs the helper, then pass `--helper-url` and `--helper-token`.

- `pywebview_list_windows`: lists native pywebview windows known to the helper.
- `pywebview_select_window`: selects a native pywebview window by `windowId`.
- `pywebview_get_window_state`: returns native window state; accepts optional `windowId`.
- `pywebview_call_window_method`: calls a native pywebview window method with optional `windowId`, required `methodName`, and optional object `args`.
- `pywebview_create_file_dialog`: opens a native file dialog through pywebview; supports optional `windowId`, `dialogType`, `directory`, `allowMultiple`, `saveFilename`, and `fileTypes`.
- `pywebview_list_exposed_apis`: lists Python APIs exposed to pywebview JavaScript; accepts optional `windowId`.
- `pywebview_call_exposed_api`: calls an exposed Python API by `name`; accepts optional `windowId` and optional array `args`.
- `pywebview_get_events`: returns helper events; supports optional `offset` and `limit`.
- `pywebview_get_logs`: returns helper logs; supports optional `offset` and `limit`.
- `pywebview_set_dialog_response`: sets the next native dialog result. `response` must be an array, or `null` to cancel. Requires `PYWEBVIEW_DEVTOOLS_ALLOW_DIALOG_MOCK=1` in the app environment.
