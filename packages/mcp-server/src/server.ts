import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import type {ParsedArguments} from './cli/options.js';
import {DevtoolsContext} from './context/DevtoolsContext.js';
import {createTools} from './tools/tools.js';
import type {ToolDefinition} from './tools/ToolDefinition.js';
import {VERSION} from './version.js';

export function createMcpServer(args: ParsedArguments): McpServer {
  const server = new McpServer(
    {
      name: 'pywebview_devtools',
      title: 'pywebview DevTools MCP server',
      version: VERSION,
    },
    {capabilities: {logging: {}}},
  );

  const context = new DevtoolsContext(args);
  for (const tool of createTools()) {
    registerTool(server, tool, context);
  }

  return server;
}

function registerTool(server: McpServer, tool: ToolDefinition, context: DevtoolsContext): void {
  server.registerTool(
    tool.name,
    {
      description: tool.description,
      inputSchema: tool.inputSchema,
    },
    async (params: Record<string, unknown>) => {
      try {
        const result = await tool.handler(params, context);

        return {
          content: [{type: 'text' as const, text: JSON.stringify(result, null, 2)}],
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        return {
          content: [{type: 'text' as const, text: message}],
          isError: true,
        };
      }
    },
  );
}
