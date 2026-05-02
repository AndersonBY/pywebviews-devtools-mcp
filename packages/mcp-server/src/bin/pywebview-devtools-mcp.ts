#!/usr/bin/env node

import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {isHelpRequest, parseArguments, usageText} from '../cli/options.js';
import {createMcpServer} from '../server.js';

if (isHelpRequest()) {
  console.log(await usageText());
  process.exit(0);
}

const args = parseArguments();
const server = createMcpServer(args);
const transport = new StdioServerTransport();
await server.connect(transport);
