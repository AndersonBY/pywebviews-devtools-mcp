import {z} from 'zod';
import type {KeyInput} from 'puppeteer-core';
import type {DevtoolsContext} from '../context/DevtoolsContext.js';
import type {ToolDefinition} from './ToolDefinition.js';

function selector(params: Record<string, unknown>, context: DevtoolsContext): string {
  const uid = String(params.uid);
  const found = context.cdp.selectorForUid(uid);

  if (!found) {
    throw new Error(`No element found for uid ${uid}. Call take_snapshot first.`);
  }

  return found;
}

export const click: ToolDefinition = {
  name: 'click',
  description: 'Click an element from take_snapshot.',
  category: 'page',
  inputSchema: {
    uid: z.string(),
    dblClick: z.boolean().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const target = selector(params, context);
    const page = await context.cdp.selected();
    await page.click(target, {clickCount: params.dblClick ? 2 : 1});

    return {ok: true};
  },
};

export const fill: ToolDefinition = {
  name: 'fill',
  description: 'Fill an element from take_snapshot.',
  category: 'page',
  inputSchema: {
    uid: z.string(),
    value: z.string(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const target = selector(params, context);
    const page = await context.cdp.selected();
    await page.focus(target);
    await page.keyboard.down('Control');
    await page.keyboard.press('A');
    await page.keyboard.up('Control');
    await page.keyboard.type(String(params.value));

    return {ok: true};
  },
};

export const fillForm: ToolDefinition = {
  name: 'fill_form',
  description: 'Fill multiple elements from take_snapshot.',
  category: 'page',
  inputSchema: {
    elements: z.array(
      z.object({
        uid: z.string(),
        value: z.string(),
      }),
    ),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const elements = Array.isArray(params.elements) ? params.elements : [];

    for (const element of elements) {
      await fill.handler(element as Record<string, unknown>, context);
    }

    return {ok: true};
  },
};

export const hover: ToolDefinition = {
  name: 'hover',
  description: 'Hover an element from take_snapshot.',
  category: 'page',
  inputSchema: {
    uid: z.string(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const target = selector(params, context);
    const page = await context.cdp.selected();
    await page.hover(target);

    return {ok: true};
  },
};

export const pressKey: ToolDefinition = {
  name: 'press_key',
  description: 'Press a keyboard key in the selected page.',
  category: 'page',
  inputSchema: {
    key: z.string(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const page = await context.cdp.selected();
    await page.keyboard.press(String(params.key) as KeyInput);

    return {ok: true};
  },
};

export const typeText: ToolDefinition = {
  name: 'type_text',
  description: 'Type text into the selected page.',
  category: 'page',
  inputSchema: {
    text: z.string(),
    submitKey: z.string().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const page = await context.cdp.selected();
    await page.keyboard.type(String(params.text));

    if (params.submitKey) {
      await page.keyboard.press(String(params.submitKey) as KeyInput);
    }

    return {ok: true};
  },
};

export const waitFor: ToolDefinition = {
  name: 'wait_for',
  description: 'Wait until any requested text appears in the selected page body.',
  category: 'page',
  inputSchema: {
    text: z.array(z.string()),
    timeout: z.number().optional(),
  },
  async handler(params, context) {
    await context.ensureStarted();
    const page = await context.cdp.selected();
    const text = Array.isArray(params.text)
      ? params.text.map(value => String(value).trim()).filter(Boolean)
      : [];

    if (text.length === 0) {
      throw new Error('wait_for requires at least one non-empty text value');
    }

    await page.waitForFunction(
      values => values.some(value => document.body.innerText.includes(value)),
      {timeout: typeof params.timeout === 'number' ? params.timeout : 5000},
      text,
    );

    return {ok: true};
  },
};

export const inputTools = [click, fill, fillForm, hover, pressKey, typeText, waitFor];
