import {AppProcess} from './AppProcess.js';
import {CdpClient} from './CdpClient.js';
import {HelperClient} from '../helper/HelperClient.js';
import type {HelperStatus} from '../helper/types.js';
import type {ParsedArguments} from '../cli/options.js';

export interface DevtoolsStatus {
  app: {
    launched: boolean;
    pid?: number;
  };
  cdp: {
    connected: boolean;
    browserUrl?: string;
    wsEndpoint?: string;
    remoteDebuggingPort?: number;
  };
  helper: {
    connected: boolean;
    url?: string;
  };
  helperStatus?: HelperStatus;
  capabilities: {
    pageAutomation: boolean;
    console: boolean;
    network: boolean;
    screenshot: boolean;
    nativeWindows: boolean;
    nativeDialogs: boolean;
    exposedPythonApis: boolean;
    performanceTrace: boolean;
    memorySnapshot: boolean;
  };
}

export class DevtoolsContext {
  readonly app = new AppProcess();
  cdp: CdpClient;
  helperClient?: HelperClient;
  private cdpBrowserUrl?: string;
  private cdpWsEndpoint?: string;
  private helperUrl?: string;
  private helperToken?: string;

  constructor(private readonly args: ParsedArguments) {
    this.cdpBrowserUrl = args.browserUrl;
    this.cdpWsEndpoint = args.wsEndpoint;
    this.cdp = new CdpClient({
      browserUrl: this.cdpBrowserUrl,
      wsEndpoint: this.cdpWsEndpoint,
    });

    if (args.helperUrl && args.helperToken) {
      this.helperUrl = args.helperUrl;
      this.helperToken = args.helperToken;
      this.helperClient = new HelperClient(args.helperUrl, args.helperToken);
    }
  }

  async ensureStarted(): Promise<void> {
    await this.app.launch({
      command: this.args.appCommand,
      cwd: this.args.appCwd,
      env: this.args.appEnv,
      remoteDebuggingPort: this.args.remoteDebuggingPort,
      helperEnabled: this.args.helper,
    });

    if (!this.args.helperUrl && this.args.helper && this.app.helperPort && this.app.helperToken) {
      const helperUrl = `http://127.0.0.1:${this.app.helperPort}`;
      if (this.helperUrl !== helperUrl || this.helperToken !== this.app.helperToken) {
        this.helperUrl = helperUrl;
        this.helperToken = this.app.helperToken;
        this.helperClient = new HelperClient(helperUrl, this.app.helperToken);
      }
    }

    if (!this.args.browserUrl && !this.args.wsEndpoint && this.app.remoteDebuggingPort) {
      const browserUrl = `http://127.0.0.1:${this.app.remoteDebuggingPort}`;
      if (this.cdpBrowserUrl !== browserUrl || this.cdpWsEndpoint !== undefined) {
        this.cdpBrowserUrl = browserUrl;
        this.cdpWsEndpoint = undefined;
        this.cdp = new CdpClient({browserUrl});
      }
    }
  }

  async status(): Promise<DevtoolsStatus> {
    let helperConnected = false;
    let helperStatus: HelperStatus | undefined;
    let cdpConnected = false;

    if (this.helperClient) {
      try {
        helperStatus = await this.helperClient.status();
        helperConnected = true;
      } catch {
        helperConnected = false;
      }
    }

    try {
      await this.cdp.pages();
      cdpConnected = true;
    } catch {
      cdpConnected = false;
    }

    return {
      app: {
        launched: this.app.process !== undefined,
        pid: this.app.process?.pid,
      },
      cdp: {
        connected: cdpConnected,
        browserUrl: this.args.browserUrl,
        wsEndpoint: this.args.wsEndpoint,
        remoteDebuggingPort: this.app.remoteDebuggingPort ?? this.args.remoteDebuggingPort,
      },
      helper: {
        connected: helperConnected,
        url: this.helperClient?.url,
      },
      helperStatus,
      capabilities: {
        pageAutomation: cdpConnected,
        console: cdpConnected,
        network: cdpConnected,
        screenshot: cdpConnected,
        nativeWindows: helperConnected,
        nativeDialogs: helperConnected,
        exposedPythonApis: helperConnected,
        performanceTrace: false,
        memorySnapshot: false,
      },
    };
  }

  async dispose(): Promise<void> {
    await this.app.dispose();
  }
}
