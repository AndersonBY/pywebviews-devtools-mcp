import path from 'node:path';
import {z} from 'zod';
import type {ToolDefinition} from './ToolDefinition.js';

export const takeScreenshot: ToolDefinition = {
  name: 'take_screenshot',
  description: 'Take a screenshot of the selected page.',
  category: 'page',
  inputSchema: {
    filePath: z.string().optional(),
    fullPage: z.boolean().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const page = await context.cdp.selected();
    const filePath = typeof params.filePath === 'string' ? path.resolve(params.filePath) : undefined;
    const data = await page.screenshot({
      path: filePath,
      fullPage: Boolean(params.fullPage),
    });

    if (filePath) {
      return {filePath};
    }

    return {
      bytes: data.length,
      mimeType: 'image/png',
      base64: Buffer.from(data).toString('base64'),
    };
  },
};
