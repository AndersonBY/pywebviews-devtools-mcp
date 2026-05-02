import type {ToolDefinition} from './ToolDefinition.js';

export const pywebviewStatus: ToolDefinition = {
  name: 'pywebview_status',
  description: 'Report pywebview DevTools MCP connection status and capabilities.',
  category: 'native',
  inputSchema: {},
  async handler(_params, context) {
    await context.ensureStarted();
    return context.status();
  },
};
