import assert from 'node:assert/strict';
import test from 'node:test';
import {
  pywebviewListWindows,
  pywebviewSetDialogResponse,
} from '../tools/native.js';
import {createTools} from '../tools/tools.js';

test('native tool returns actionable error without helper', async () => {
  const context = {ensureStarted: async () => {}, helperClient: undefined};
  await assert.rejects(
    () => pywebviewListWindows.handler({}, context as never),
    /Native pywebview helper is not connected/,
  );
});

test('set dialog response schema accepts null cancellation response', () => {
  const result = pywebviewSetDialogResponse.inputSchema.response.safeParse(null);

  assert.equal(result.success, true);
});

test('set dialog response forwards null cancellation response', async () => {
  const calls: Array<[string, Record<string, unknown> | undefined]> = [];
  const helperResponse = {ok: true};
  const context = {
    ensureStarted: async () => {},
    helperClient: {
      rpc: async (method: string, params?: Record<string, unknown>) => {
        calls.push([method, params]);
        return helperResponse;
      },
    },
  };

  const result = await pywebviewSetDialogResponse.handler(
    {response: null},
    context as never,
  );

  assert.equal(result, helperResponse);
  assert.deepEqual(calls, [
    ['set_dialog_response', {response: null}],
  ]);
});

test('set dialog response forwards array response', async () => {
  const calls: Array<[string, Record<string, unknown> | undefined]> = [];
  const helperResponse = {ok: true};
  const context = {
    ensureStarted: async () => {},
    helperClient: {
      rpc: async (method: string, params?: Record<string, unknown>) => {
        calls.push([method, params]);
        return helperResponse;
      },
    },
  };

  const result = await pywebviewSetDialogResponse.handler(
    {response: ['C:\\tmp\\file.txt']},
    context as never,
  );

  assert.equal(result, helperResponse);
  assert.deepEqual(calls, [
    ['set_dialog_response', {response: ['C:\\tmp\\file.txt']}],
  ]);
});

test('createTools registers native tools', () => {
  const toolNames = createTools().map((tool) => tool.name);

  assert.deepEqual(toolNames.slice(-10), [
    'pywebview_list_windows',
    'pywebview_select_window',
    'pywebview_get_window_state',
    'pywebview_call_window_method',
    'pywebview_create_file_dialog',
    'pywebview_list_exposed_apis',
    'pywebview_call_exposed_api',
    'pywebview_get_events',
    'pywebview_get_logs',
    'pywebview_set_dialog_response',
  ]);
});
