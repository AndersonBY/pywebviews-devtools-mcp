import {z} from 'zod';
import type {ToolDefinition} from './ToolDefinition.js';

export const listPages: ToolDefinition = {
  name: 'list_pages',
  description: 'List pages available through the Chrome DevTools Protocol.',
  category: 'page',
  inputSchema: {},
  async handler(_params, context) {
    await context.ensureStarted();
    const pages = await context.cdp.pages();

    return {
      pages: pages.map((page, index) => ({
        pageId: index,
        url: page.url(),
      })),
    };
  },
};

export const selectPage: ToolDefinition = {
  name: 'select_page',
  description: 'Select a page for subsequent CDP tools.',
  category: 'page',
  inputSchema: {
    pageId: z.number().describe('Zero-based page id from list_pages.'),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const pageId = Number(params.pageId);
    await context.cdp.selectPage(pageId);

    return {selected: pageId};
  },
};

export const resizePage: ToolDefinition = {
  name: 'resize_page',
  description: 'Resize the selected page viewport.',
  category: 'emulation',
  inputSchema: {
    width: z.number(),
    height: z.number(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const page = await context.cdp.selected();
    await page.setViewport({
      width: Number(params.width),
      height: Number(params.height),
    });

    return {ok: true};
  },
};
