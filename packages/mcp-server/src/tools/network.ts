import {z} from 'zod';
import type {ToolDefinition} from './ToolDefinition.js';

export const listNetworkRequests: ToolDefinition = {
  name: 'list_network_requests',
  description: 'List network requests collected from the selected page.',
  category: 'network',
  inputSchema: {},
  async handler(_params, context) {
    await context.ensureStarted();
    await context.cdp.selected();

    return {
      requests: context.cdp
        .getNetworkRequests()
        .map((request, reqid) => ({reqid, ...request})),
    };
  },
};

export const getNetworkRequest: ToolDefinition = {
  name: 'get_network_request',
  description: 'Get a network request by reqid.',
  category: 'network',
  inputSchema: {
    reqid: z.number(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    await context.cdp.selected();

    const reqid = Number(params.reqid);
    const request = context.cdp.getNetworkRequests()[reqid];

    if (!request) {
      throw new Error(`No network request found for reqid ${params.reqid}`);
    }

    return {reqid, ...request};
  },
};
