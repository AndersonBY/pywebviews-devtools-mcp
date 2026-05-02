import {z} from 'zod';
import type {DevtoolsContext} from '../context/DevtoolsContext.js';
import type {ToolDefinition} from './ToolDefinition.js';

function requireHelper(context: DevtoolsContext) {
  if (!context.helperClient) {
    throw new Error(
      'Native pywebview helper is not connected. Add `import pywebview_devtools; pywebview_devtools.enable()` to the app entry point or pass --helper-url and --helper-token.',
    );
  }

  return context.helperClient;
}

export const pywebviewListWindows: ToolDefinition = {
  name: 'pywebview_list_windows',
  description: 'List native pywebview windows through the helper.',
  category: 'native',
  inputSchema: {},
  async handler(_params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('list_windows');
  },
};

export const pywebviewSelectWindow: ToolDefinition = {
  name: 'pywebview_select_window',
  description: 'Select a native pywebview window through the helper.',
  category: 'native',
  inputSchema: {
    windowId: z.string(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('select_window', {
      windowId: params.windowId,
    });
  },
};

export const pywebviewGetWindowState: ToolDefinition = {
  name: 'pywebview_get_window_state',
  description: 'Get native pywebview window state through the helper.',
  category: 'native',
  inputSchema: {
    windowId: z.string().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('get_window_state', {
      windowId: params.windowId,
    });
  },
};

export const pywebviewCallWindowMethod: ToolDefinition = {
  name: 'pywebview_call_window_method',
  description: 'Call a native pywebview window method through the helper.',
  category: 'native',
  inputSchema: {
    windowId: z.string().optional(),
    methodName: z.string(),
    args: z.record(z.unknown()).optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('call_window_method', {
      windowId: params.windowId,
      methodName: params.methodName,
      args: params.args ?? {},
    });
  },
};

export const pywebviewCreateFileDialog: ToolDefinition = {
  name: 'pywebview_create_file_dialog',
  description: 'Create a native pywebview file dialog through the helper.',
  category: 'native',
  inputSchema: {
    windowId: z.string().optional(),
    dialogType: z.number().optional(),
    directory: z.string().optional(),
    allowMultiple: z.boolean().optional(),
    saveFilename: z.string().optional(),
    fileTypes: z.array(z.string()).optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('create_file_dialog', params);
  },
};

export const pywebviewListExposedApis: ToolDefinition = {
  name: 'pywebview_list_exposed_apis',
  description: 'List Python APIs exposed to pywebview JavaScript through the helper.',
  category: 'native',
  inputSchema: {
    windowId: z.string().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('list_exposed_apis', {
      windowId: params.windowId,
    });
  },
};

export const pywebviewCallExposedApi: ToolDefinition = {
  name: 'pywebview_call_exposed_api',
  description: 'Call a Python API exposed to pywebview JavaScript through the helper.',
  category: 'native',
  inputSchema: {
    windowId: z.string().optional(),
    name: z.string(),
    args: z.array(z.unknown()).optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('call_exposed_api', {
      windowId: params.windowId,
      name: params.name,
      args: params.args ?? [],
    });
  },
};

export const pywebviewGetEvents: ToolDefinition = {
  name: 'pywebview_get_events',
  description: 'Get native pywebview helper events.',
  category: 'native',
  inputSchema: {
    offset: z.number().optional(),
    limit: z.number().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('get_events', params);
  },
};

export const pywebviewGetLogs: ToolDefinition = {
  name: 'pywebview_get_logs',
  description: 'Get native pywebview helper logs.',
  category: 'native',
  inputSchema: {
    offset: z.number().optional(),
    limit: z.number().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('get_logs', params);
  },
};

export const pywebviewSetDialogResponse: ToolDefinition = {
  name: 'pywebview_set_dialog_response',
  description: 'Set the next native pywebview dialog response through the helper.',
  category: 'native',
  inputSchema: {
    response: z.union([z.array(z.unknown()), z.null()]),
  },
  async handler(params, context) {
    await context.ensureStarted();
    return requireHelper(context).rpc('set_dialog_response', {
      response: params.response,
    });
  },
};

export const nativeTools: ToolDefinition[] = [
  pywebviewListWindows,
  pywebviewSelectWindow,
  pywebviewGetWindowState,
  pywebviewCallWindowMethod,
  pywebviewCreateFileDialog,
  pywebviewListExposedApis,
  pywebviewCallExposedApi,
  pywebviewGetEvents,
  pywebviewGetLogs,
  pywebviewSetDialogResponse,
];
