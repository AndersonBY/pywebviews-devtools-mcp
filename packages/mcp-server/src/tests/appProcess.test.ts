import assert from 'node:assert/strict';
import nodeProcess from 'node:process';
import test from 'node:test';

import {AppProcess} from '../context/AppProcess.js';
import {DevtoolsContext} from '../context/DevtoolsContext.js';

function nodeCommand(script: string): string {
  const escapedScript = script.replaceAll('"', '\\"');
  return `"${nodeProcess.execPath}" -e "${escapedScript}"`;
}

test('drains launched child stdout and stderr streams', async () => {
  const app = new AppProcess();

  await app.launch({
    command: nodeCommand('setTimeout(() => {}, 1000)'),
    env: {},
    helperEnabled: false,
  });

  assert.equal(app.process?.stdout.readableFlowing, true);
  assert.equal(app.process?.stderr.readableFlowing, true);

  await app.dispose();
});

test('dispose terminates a launched child process', async () => {
  const app = new AppProcess();

  await app.launch({
    command: nodeCommand('setTimeout(() => {}, 10000)'),
    env: {},
    helperEnabled: false,
  });

  assert.notEqual(app.process, undefined);

  await app.dispose();

  assert.equal(app.process, undefined);
});

test('status reports launched false after child exits', async () => {
  const context = new DevtoolsContext({
    appCommand: nodeCommand(''),
    appEnv: {},
    helper: false,
    categoryNative: true,
    categoryNetwork: true,
    categoryEmulation: true,
    categoryPerformance: false,
    slim: false,
  });

  await context.ensureStarted();
  await new Promise((resolve) => setTimeout(resolve, 500));

  const status = await context.status();

  assert.equal(status.app.launched, false);
});
