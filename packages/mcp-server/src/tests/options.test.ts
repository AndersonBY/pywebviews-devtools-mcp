import assert from 'node:assert/strict';
import test from 'node:test';

import {isHelpRequest, parseArguments} from '../cli/options.js';

test('parses app command, cwd, and native category default', () => {
  const args = parseArguments([
    'node',
    'bin',
    '--app-command',
    'python main.py',
    '--app-cwd',
    'C:/app',
  ]);

  assert.equal(args.appCommand, 'python main.py');
  assert.equal(args.appCwd, 'C:/app');
  assert.equal(args.categoryNative, true);
});

test('requires helper token when helper url is provided', () => {
  assert.throws(
    () =>
      parseArguments([
        'node',
        'bin',
        '--helper-url',
        'http://127.0.0.1:9000',
      ]),
    /helper-token/,
  );
});

test('parses repeated app env values', () => {
  const args = parseArguments([
    'node',
    'bin',
    '--app-env',
    'A=1',
    '--app-env',
    'B=two',
  ]);

  assert.deepEqual(args.appEnv, {A: '1', B: 'two'});
});

test('detects help requests before stdio server startup', () => {
  assert.equal(isHelpRequest(['node', 'bin', '--help']), true);
  assert.equal(isHelpRequest(['node', 'bin', '-h']), true);
  assert.equal(isHelpRequest(['node', 'bin', '--app-command', 'python main.py']), false);
});
