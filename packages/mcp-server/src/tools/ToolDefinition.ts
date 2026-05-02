import {z} from 'zod';
import type {DevtoolsContext} from '../context/DevtoolsContext.js';
import type {ToolCategory} from './categories.js';

export interface ToolDefinition {
  name: string;
  description: string;
  category: ToolCategory;
  inputSchema: z.ZodRawShape;
  handler(
    params: Record<string, unknown>,
    context: DevtoolsContext,
  ): Promise<unknown>;
}
