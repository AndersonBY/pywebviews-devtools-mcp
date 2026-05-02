import type {ToolDefinition} from './ToolDefinition.js';
import {getConsoleMessage, listConsoleMessages} from './console.js';
import {inputTools} from './input.js';
import {nativeTools} from './native.js';
import {getNetworkRequest, listNetworkRequests} from './network.js';
import {listPages, resizePage, selectPage} from './pages.js';
import {evaluateScript} from './script.js';
import {takeScreenshot} from './screenshot.js';
import {takeSnapshot} from './snapshot.js';
import {pywebviewStatus} from './status.js';

export function createTools(): ToolDefinition[] {
  return [
    pywebviewStatus,
    listPages,
    selectPage,
    resizePage,
    evaluateScript,
    takeScreenshot,
    takeSnapshot,
    listConsoleMessages,
    getConsoleMessage,
    listNetworkRequests,
    getNetworkRequest,
    ...inputTools,
    ...nativeTools,
  ];
}
