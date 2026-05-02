import yargs from 'yargs';
import {hideBin} from 'yargs/helpers';

export interface ParsedArguments {
  appCommand?: string;
  appCwd?: string;
  appEnv: Record<string, string>;
  remoteDebuggingPort?: number;
  browserUrl?: string;
  wsEndpoint?: string;
  helperUrl?: string;
  helperToken?: string;
  helper: boolean;
  categoryNative: boolean;
  categoryNetwork: boolean;
  categoryEmulation: boolean;
  categoryPerformance: boolean;
  logFile?: string;
  slim: boolean;
}

export function parseEnv(values: Array<string | number> = []): Record<string, string> {
  const env: Record<string, string> = {};

  for (const value of values) {
    const item = String(value);
    const separator = item.indexOf('=');

    if (separator <= 0) {
      throw new Error(`Invalid app-env value "${item}". Expected KEY=VALUE.`);
    }

    env[item.slice(0, separator)] = item.slice(separator + 1);
  }

  return env;
}

export function isHelpRequest(argv = process.argv): boolean {
  return hideBin(argv).some((arg) => arg === '--help' || arg === '-h');
}

export function usageText(): Promise<string> {
  return yargs([])
    .scriptName('pywebview-devtools-mcp')
    .usage('$0 [options]')
    .option('app-command', {type: 'string'})
    .option('app-cwd', {type: 'string'})
    .option('app-env', {type: 'array'})
    .option('remote-debugging-port', {type: 'number'})
    .option('browser-url', {type: 'string'})
    .option('ws-endpoint', {type: 'string'})
    .option('helper-url', {type: 'string'})
    .option('helper-token', {type: 'string'})
    .option('helper', {type: 'boolean', default: true})
    .option('category-native', {type: 'boolean', default: true})
    .option('category-network', {type: 'boolean', default: true})
    .option('category-emulation', {type: 'boolean', default: true})
    .option('category-performance', {type: 'boolean', default: false})
    .option('log-file', {type: 'string'})
    .option('slim', {type: 'boolean', default: false})
    .help()
    .version(false)
    .getHelp();
}

export function parseArguments(argv = process.argv): ParsedArguments {
  const parsed = yargs(hideBin(argv))
    .scriptName('pywebview-devtools-mcp')
    .help(false)
    .version(false)
    .exitProcess(false)
    .option('app-command', {type: 'string'})
    .option('app-cwd', {type: 'string'})
    .option('app-env', {type: 'array'})
    .option('remote-debugging-port', {type: 'number'})
    .option('browser-url', {type: 'string'})
    .option('ws-endpoint', {type: 'string'})
    .option('helper-url', {type: 'string'})
    .option('helper-token', {type: 'string'})
    .option('helper', {type: 'boolean', default: true})
    .option('category-native', {type: 'boolean', default: true})
    .option('category-network', {type: 'boolean', default: true})
    .option('category-emulation', {type: 'boolean', default: true})
    .option('category-performance', {type: 'boolean', default: false})
    .option('log-file', {type: 'string'})
    .option('slim', {type: 'boolean', default: false})
    .check((args) => {
      if (args.helperUrl && !args.helperToken) {
        throw new Error('--helper-url requires --helper-token');
      }

      if (args.browserUrl && args.wsEndpoint) {
        throw new Error('--browser-url conflicts with --ws-endpoint');
      }

      return true;
    })
    .fail((message, error) => {
      throw error ?? new Error(message);
    })
    .parseSync();

  return {
    appCommand: parsed.appCommand,
    appCwd: parsed.appCwd,
    appEnv: parseEnv(parsed.appEnv),
    remoteDebuggingPort: parsed.remoteDebuggingPort,
    browserUrl: parsed.browserUrl,
    wsEndpoint: parsed.wsEndpoint,
    helperUrl: parsed.helperUrl,
    helperToken: parsed.helperToken,
    helper: parsed.helper,
    categoryNative: parsed.categoryNative,
    categoryNetwork: parsed.categoryNetwork,
    categoryEmulation: parsed.categoryEmulation,
    categoryPerformance: parsed.categoryPerformance,
    logFile: parsed.logFile,
    slim: parsed.slim,
  };
}
