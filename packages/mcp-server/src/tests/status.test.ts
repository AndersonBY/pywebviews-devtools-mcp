import assert from 'node:assert/strict';
import test from 'node:test';

import {DevtoolsContext} from '../context/DevtoolsContext.js';

test('reports disconnected helper and disabled capabilities without launch inputs', async () => {
  const context = new DevtoolsContext({
    appEnv: {},
    helper: false,
    categoryNative: true,
    categoryNetwork: true,
    categoryEmulation: true,
    categoryPerformance: false,
    slim: false,
  });

  const status = await context.status();

  assert.equal(status.helper.connected, false);
  assert.equal(status.capabilities.nativeWindows, false);
  assert.equal(status.capabilities.pageAutomation, false);
});

test('preserves launch-mode cdp client across repeated startup checks', async () => {
  const context = new DevtoolsContext({
    appCommand: 'python app.py',
    appEnv: {},
    helper: false,
    categoryNative: true,
    categoryNetwork: true,
    categoryEmulation: true,
    categoryPerformance: false,
    slim: false,
  });

  context.app.launch = async () => {
    context.app.remoteDebuggingPort = 9222;
  };

  await context.ensureStarted();
  const firstCdp = context.cdp;

  await context.ensureStarted();

  assert.equal(context.cdp, firstCdp);
});

test('refreshes launch-mode helper client when app restarts with a new helper port', async () => {
  const context = new DevtoolsContext({
    appCommand: 'python app.py',
    appEnv: {},
    helper: true,
    categoryNative: true,
    categoryNetwork: true,
    categoryEmulation: true,
    categoryPerformance: false,
    slim: false,
  });
  const helperPorts = [52326, 45628];
  const helperTokens = ['first-token', 'second-token'];
  let launches = 0;

  context.app.launch = async () => {
    context.app.process = {} as typeof context.app.process;
    context.app.helperPort = helperPorts[launches];
    context.app.helperToken = helperTokens[launches];
    launches += 1;
  };

  await context.ensureStarted();
  assert.equal(context.helperClient?.url, 'http://127.0.0.1:52326');

  context.app.process = undefined;
  await context.ensureStarted();

  assert.equal(context.helperClient?.url, 'http://127.0.0.1:45628');
});
