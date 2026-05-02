import puppeteer, {type Browser, type Page} from 'puppeteer-core';

const MAX_COLLECTED_EVENTS = 200;

export interface CdpOptions {
  browserUrl?: string;
  wsEndpoint?: string;
}

interface PageState {
  consoleMessages: Array<{type: string; text: string}>;
  requests: Array<{url: string; method: string; resourceType: string}>;
  uidSelectors: Map<string, string>;
  collectorAttached: boolean;
}

export class CdpClient {
  private browser?: Browser;
  private selectedPage?: Page;
  private pageStates = new WeakMap<Page, PageState>();

  constructor(private readonly options: CdpOptions) {}

  async ensureConnected(): Promise<Browser> {
    if (this.browser?.connected) {
      return this.browser;
    }

    if (!this.options.browserUrl && !this.options.wsEndpoint) {
      throw new Error(
        'No CDP endpoint is configured. Use --browser-url, --ws-endpoint, or --app-command.',
      );
    }

    this.browser = await puppeteer.connect({
      browserURL: this.options.browserUrl,
      browserWSEndpoint: this.options.wsEndpoint,
      defaultViewport: null,
    });

    return this.browser;
  }

  async pages(): Promise<Page[]> {
    const browser = await this.ensureConnected();
    return browser.pages();
  }

  async selected(): Promise<Page> {
    if (this.selectedPage && !this.selectedPage.isClosed()) {
      this.attachCollectors(this.selectedPage);
      return this.selectedPage;
    }

    const pages = await this.pages();
    const page = pages[0];

    if (!page) {
      throw new Error('No WebView2 page is available through CDP.');
    }

    this.selectedPage = page;
    this.attachCollectors(page);
    return page;
  }

  async selectPage(pageId: number): Promise<Page> {
    const pages = await this.pages();
    const page = pages[pageId];

    if (!page) {
      throw new Error(`No page found for pageId ${pageId}`);
    }

    this.selectedPage = page;
    this.attachCollectors(page);
    return page;
  }

  private attachCollectors(page: Page): void {
    const state = this.stateFor(page);

    if (state.collectorAttached) {
      return;
    }

    state.collectorAttached = true;
    page.on('console', message => {
      pushBounded(state.consoleMessages, {type: message.type(), text: message.text()});
    });
    page.on('request', request => {
      pushBounded(state.requests, {
        url: request.url(),
        method: request.method(),
        resourceType: request.resourceType(),
      });
    });
  }

  getConsoleMessages(): Array<{type: string; text: string}> {
    return this.selectedState().consoleMessages;
  }

  getNetworkRequests(): Array<{url: string; method: string; resourceType: string}> {
    return this.selectedState().requests;
  }

  rememberUid(uid: string, selector: string): void {
    this.selectedState().uidSelectors.set(uid, selector);
  }

  selectorForUid(uid: string): string | undefined {
    return this.selectedState().uidSelectors.get(uid);
  }

  private selectedState(): PageState {
    if (!this.selectedPage) {
      throw new Error('No selected page is available.');
    }

    return this.stateFor(this.selectedPage);
  }

  private stateFor(page: Page): PageState {
    let state = this.pageStates.get(page);

    if (!state) {
      state = {
        consoleMessages: [],
        requests: [],
        uidSelectors: new Map(),
        collectorAttached: false,
      };
      this.pageStates.set(page, state);
    }

    return state;
  }
}

function pushBounded<T>(items: T[], item: T): void {
  items.push(item);

  if (items.length > MAX_COLLECTED_EVENTS) {
    items.splice(0, items.length - MAX_COLLECTED_EVENTS);
  }
}
