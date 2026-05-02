import type {ToolDefinition} from './ToolDefinition.js';

interface SnapshotElement {
  uid: string;
  tag: string;
  text: string;
  role: string | null;
  snapshot: string;
}

export const takeSnapshot: ToolDefinition = {
  name: 'take_snapshot',
  description: 'Take an accessibility-oriented snapshot of interactive page elements.',
  category: 'page',
  inputSchema: {},
  async handler(_params, context) {
    await context.ensureStarted();
    const page = await context.cdp.selected();
    const snapshot = `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const elements = await page.evaluate(snapshotId => {
      return Array.from(
        document.querySelectorAll<HTMLElement>(
          'button,a,input,textarea,select,[role],[tabindex]',
        ),
      )
        .slice(0, 200)
        .map((element, index) => {
          const uid = `el-${index + 1}`;
          element.setAttribute('data-pywebview-devtools-uid', uid);
          element.setAttribute('data-pywebview-devtools-snapshot', snapshotId);
          const label =
            element.innerText ||
            element.getAttribute('aria-label') ||
            element.getAttribute('placeholder') ||
            (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
              ? element.value
              : '') ||
            '';

          return {
            uid,
            tag: element.tagName.toLowerCase(),
            text: label.trim().slice(0, 120),
            role: element.getAttribute('role'),
            snapshot: snapshotId,
          };
        });
    }, snapshot);

    for (const element of elements as SnapshotElement[]) {
      context.cdp.rememberUid(
        element.uid,
        `[data-pywebview-devtools-snapshot="${element.snapshot}"][data-pywebview-devtools-uid="${element.uid}"]`,
      );
    }

    return {elements};
  },
};
