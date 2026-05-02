import {z} from 'zod';
import type {ToolDefinition} from './ToolDefinition.js';

export const evaluateScript: ToolDefinition = {
  name: 'evaluate_script',
  description: 'Evaluate a JavaScript function in the selected page.',
  category: 'page',
  inputSchema: {
    function: z.string(),
    args: z.array(z.unknown()).optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const page = await context.cdp.selected();
    const fn = String(params.function);
    const args = Array.isArray(params.args) ? params.args : [];
    const result = await page.evaluate((functionSource, functionArgs) => {
      const candidate = globalThis.eval(`(${functionSource})`);

      if (typeof candidate !== 'function') {
        throw new Error('evaluate_script function must evaluate to a function.');
      }

      return candidate(...functionArgs);
    }, fn, args);

    return {result};
  },
};
