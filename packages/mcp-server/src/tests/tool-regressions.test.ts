import assert from 'node:assert/strict';
import test from 'node:test';

import type {DevtoolsContext} from '../context/DevtoolsContext.js';
import {inputTools} from '../tools/input.js';
import {evaluateScript} from '../tools/script.js';
import {takeScreenshot} from '../tools/screenshot.js';
import {createTools} from '../tools/tools.js';

test('evaluate_script does not execute user source in the server process', async () => {
  const marker = '__evaluateScriptServerSideExecuted';
  delete (globalThis as Record<string, unknown>)[marker];

  const page = {
    async evaluate(pageFunction: unknown, functionSource: string, functionArgs: unknown[]) {
      assert.equal(typeof pageFunction, 'function');
      assert.equal(functionSource, `(globalThis.${marker} = true, () => 1)`);
      assert.deepEqual(functionArgs, []);
      return 1;
    },
  };
  const context = {
    async ensureStarted() {},
    cdp: {
      async selected() {
        return page;
      },
    },
  } as unknown as DevtoolsContext;

  const result = await evaluateScript.handler(
    {function: `(globalThis.${marker} = true, () => 1)`},
    context,
  );

  assert.deepEqual(result, {result: 1});
  assert.equal((globalThis as Record<string, unknown>)[marker], undefined);
});

test('take_screenshot returns base64 image data without a file path', async () => {
  const data = Buffer.from([0, 1, 2, 3]);
  const page = {
    async screenshot() {
      return data;
    },
  };
  const context = {
    async ensureStarted() {},
    cdp: {
      async selected() {
        return page;
      },
    },
  } as unknown as DevtoolsContext;

  const result = await takeScreenshot.handler({}, context);

  assert.deepEqual(result, {
    bytes: 4,
    mimeType: 'image/png',
    base64: data.toString('base64'),
  });
});

test('createTools registers Task 9 tools in the expected order', () => {
  const names = createTools().map(tool => tool.name);

  assert.deepEqual(names.slice(0, 18), [
    'pywebview_status',
    'list_pages',
    'select_page',
    'resize_page',
    'evaluate_script',
    'take_screenshot',
    'take_snapshot',
    'list_console_messages',
    'get_console_message',
    'list_network_requests',
    'get_network_request',
    'click',
    'fill',
    'fill_form',
    'hover',
    'press_key',
    'type_text',
    'wait_for',
  ]);
});

test('click requires a uid from take_snapshot', async () => {
  const click = inputTools.find(tool => tool.name === 'click');
  assert.ok(click);

  const context = {
    async ensureStarted() {},
    cdp: {
      selectorForUid() {
        return undefined;
      },
    },
  } as unknown as DevtoolsContext;

  await assert.rejects(
    () => click.handler({uid: 'el-1'}, context),
    /No element found for uid el-1\. Call take_snapshot first\./,
  );
});

test('wait_for rejects empty text values', async () => {
  const waitFor = inputTools.find(tool => tool.name === 'wait_for');
  assert.ok(waitFor);

  const context = {
    async ensureStarted() {},
    cdp: {
      async selected() {
        return {
          async waitForFunction() {
            throw new Error('waitForFunction should not be called');
          },
        };
      },
    },
  } as unknown as DevtoolsContext;

  await assert.rejects(
    () => waitFor.handler({text: [' ', '']}, context),
    /wait_for requires at least one non-empty text value/,
  );
});

test('take_snapshot remembers selectors with a snapshot generation token', async () => {
  let rememberedSelector = '';
  const page = {
    async evaluate(pageFunction: () => unknown) {
      assert.equal(typeof pageFunction, 'function');
      return [{uid: 'el-1', tag: 'button', text: 'Save', role: null}];
    },
  };
  const context = {
    async ensureStarted() {},
    cdp: {
      async selected() {
        return page;
      },
      rememberUid(_uid: string, selector: string) {
        rememberedSelector = selector;
      },
    },
  } as unknown as DevtoolsContext;

  const {takeSnapshot} = await import('../tools/snapshot.js');
  await takeSnapshot.handler({}, context);

  assert.match(rememberedSelector, /data-pywebview-devtools-snapshot/);
  assert.match(rememberedSelector, /data-pywebview-devtools-uid="el-1"/);
});
