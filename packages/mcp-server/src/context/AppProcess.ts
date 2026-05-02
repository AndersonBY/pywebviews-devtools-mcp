import {randomBytes} from 'node:crypto';
import net from 'node:net';
import {
  execFile,
  spawn,
  type ChildProcessWithoutNullStreams,
} from 'node:child_process';
import nodeProcess from 'node:process';
import {promisify} from 'node:util';

const execFileAsync = promisify(execFile);

export interface LaunchOptions {
  command?: string;
  cwd?: string;
  env: Record<string, string>;
  remoteDebuggingPort?: number;
  helperEnabled: boolean;
}

export function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();

    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : undefined;

      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        if (port === undefined) {
          reject(new Error('Unable to allocate a free port.'));
          return;
        }

        resolve(port);
      });
    });
  });
}

export class AppProcess {
  process?: ChildProcessWithoutNullStreams;
  helperToken?: string;
  helperPort?: number;
  remoteDebuggingPort?: number;

  async launch(options: LaunchOptions): Promise<void> {
    if (!options.command || this.process) {
      return;
    }

    this.remoteDebuggingPort = options.remoteDebuggingPort ?? (await findFreePort());
    this.helperPort = await findFreePort();
    this.helperToken = randomBytes(24).toString('hex');

    this.process = spawn(options.command, {
      cwd: options.cwd,
      env: {
        ...nodeProcess.env,
        ...options.env,
        PYWEBVIEW_REMOTE_DEBUGGING_PORT: String(this.remoteDebuggingPort),
        PYWEBVIEW_DEVTOOLS: options.helperEnabled ? '1' : '0',
        PYWEBVIEW_DEVTOOLS_HOST: '127.0.0.1',
        PYWEBVIEW_DEVTOOLS_PORT: String(this.helperPort),
        PYWEBVIEW_DEVTOOLS_TOKEN: this.helperToken,
      },
      shell: true,
    });

    this.process.stdout.resume();
    this.process.stderr.resume();

    this.process.once('exit', () => {
      this.process = undefined;
    });
    this.process.once('close', () => {
      this.process = undefined;
    });
    this.process.once('error', () => {
      this.process = undefined;
    });
  }

  async dispose(): Promise<void> {
    const child = this.process;

    if (!child) {
      return;
    }

    this.process = undefined;

    if (child.exitCode !== null || child.killed) {
      return;
    }

    if (nodeProcess.platform === 'win32' && child.pid !== undefined) {
      try {
        await execFileAsync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
      } catch {
        child.kill();
      }
      return;
    }

    child.kill();
  }
}
