import assert from 'node:assert/strict';
import http from 'node:http';
import type {AddressInfo} from 'node:net';
import test from 'node:test';

import {HelperClient} from '../helper/HelperClient.js';

async function withServer(
  handler: http.RequestListener,
  callback: (url: string) => Promise<void>,
): Promise<void> {
  const server = http.createServer(handler);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    const address = server.address() as AddressInfo;
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test('includes response status and body text on helper HTTP errors', async () => {
  await withServer((_request, response) => {
    response.statusCode = 503;
    response.end('service unavailable');
  }, async (url) => {
    const client = new HelperClient(url, 'token');

    await assert.rejects(
      () => client.status(),
      /503.*service unavailable/,
    );
  });
});

test('aborts helper requests after timeout', async () => {
  await withServer((_request, _response) => {
    // Leave the request open until the client timeout aborts it.
  }, async (url) => {
    const client = new HelperClient(url, 'token', 50);

    await assert.rejects(
      () => client.status(),
      /timed out|aborted/i,
    );
  });
});
