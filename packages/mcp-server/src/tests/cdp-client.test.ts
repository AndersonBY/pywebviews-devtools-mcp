import assert from 'node:assert/strict';
import test from 'node:test';

import {CdpClient} from '../context/CdpClient.js';

type Handler = (event: unknown) => void;

class FakePage {
  readonly handlers = new Map<string, Handler[]>();
  closed = false;

  constructor(readonly pageUrl: string) {}

  isClosed() {
    return this.closed;
  }

  url() {
    return this.pageUrl;
  }

  on(event: string, handler: Handler) {
    this.handlers.set(event, [...(this.handlers.get(event) ?? []), handler]);
  }

  emit(event: string, payload: unknown) {
    for (const handler of this.handlers.get(event) ?? []) {
      handler(payload);
    }
  }
}

class FakeBrowser {
  connected = true;

  constructor(private readonly fakePages: FakePage[]) {}

  async pages() {
    return this.fakePages;
  }
}

test('throws actionable error when no cdp endpoint is configured', async () => {
  const client = new CdpClient({});
  await assert.rejects(() => client.ensureConnected(), /No CDP endpoint/);
});

test('console and network collectors are selected-page isolated', async () => {
  const pageA = new FakePage('https://example.test/a');
  const pageB = new FakePage('https://example.test/b');
  const client = new CdpClient({});
  Object.assign(client, {
    browser: new FakeBrowser([pageA, pageB]),
  });

  await client.selectPage(0);
  pageA.emit('console', {type: () => 'log', text: () => 'from-a'});
  pageA.emit('request', {
    url: () => 'https://example.test/a.js',
    method: () => 'GET',
    resourceType: () => 'script',
  });

  await client.selectPage(1);
  pageB.emit('console', {type: () => 'error', text: () => 'from-b'});
  pageB.emit('request', {
    url: () => 'https://example.test/b.css',
    method: () => 'POST',
    resourceType: () => 'stylesheet',
  });

  assert.deepEqual(client.getConsoleMessages(), [{type: 'error', text: 'from-b'}]);
  assert.deepEqual(client.getNetworkRequests(), [
    {url: 'https://example.test/b.css', method: 'POST', resourceType: 'stylesheet'},
  ]);

  await client.selectPage(0);
  assert.deepEqual(client.getConsoleMessages(), [{type: 'log', text: 'from-a'}]);
  assert.deepEqual(client.getNetworkRequests(), [
    {url: 'https://example.test/a.js', method: 'GET', resourceType: 'script'},
  ]);
});

test('console and network collectors keep the newest 200 entries', async () => {
  const page = new FakePage('https://example.test');
  const client = new CdpClient({});
  Object.assign(client, {
    browser: new FakeBrowser([page]),
  });

  await client.selected();

  for (let index = 0; index < 205; index += 1) {
    page.emit('console', {type: () => 'log', text: () => `message-${index}`});
    page.emit('request', {
      url: () => `https://example.test/${index}`,
      method: () => 'GET',
      resourceType: () => 'xhr',
    });
  }

  const messages = client.getConsoleMessages();
  const requests = client.getNetworkRequests();

  assert.equal(messages.length, 200);
  assert.equal(messages[0]?.text, 'message-5');
  assert.equal(messages[199]?.text, 'message-204');
  assert.equal(requests.length, 200);
  assert.equal(requests[0]?.url, 'https://example.test/5');
  assert.equal(requests[199]?.url, 'https://example.test/204');
});

test('uid selectors are selected-page local', async () => {
  const pageA = new FakePage('https://example.test/a');
  const pageB = new FakePage('https://example.test/b');
  const client = new CdpClient({});
  Object.assign(client, {
    browser: new FakeBrowser([pageA, pageB]),
  });

  await client.selectPage(0);
  client.rememberUid('el-1', '[data-pywebview-devtools-uid="el-1"]');

  await client.selectPage(1);
  assert.equal(client.selectorForUid('el-1'), undefined);
});
