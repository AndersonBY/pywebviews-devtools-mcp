import {z} from 'zod';
import type {ToolDefinition} from './ToolDefinition.js';

export const listConsoleMessages: ToolDefinition = {
  name: 'list_console_messages',
  description: 'List console messages collected from the selected page.',
  category: 'page',
  inputSchema: {},
  async handler(_params, context) {
    await context.ensureStarted();
    await context.cdp.selected();

    return {
      messages: context.cdp
        .getConsoleMessages()
        .map((message, msgid) => ({msgid, ...message})),
    };
  },
};

export const getConsoleMessage: ToolDefinition = {
  name: 'get_console_message',
  description: 'Get a console message by msgid.',
  category: 'page',
  inputSchema: {
    msgid: z.number(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    await context.cdp.selected();

    const msgid = Number(params.msgid);
    const message = context.cdp.getConsoleMessages()[msgid];

    if (!message) {
      throw new Error(`No console message found for msgid ${params.msgid}`);
    }

    return {msgid, ...message};
  },
};
