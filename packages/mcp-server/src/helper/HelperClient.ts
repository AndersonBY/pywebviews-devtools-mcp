import type {HelperRpcResponse, HelperStatus} from './types.js';

export class HelperClient {
  constructor(
    readonly url: string,
    private readonly token: string,
    private readonly timeoutMs = 5000,
  ) {}

  async status(): Promise<HelperStatus> {
    const response = await this.fetchWithTimeout(`${this.url}/status`, {
      headers: this.headers(),
    });

    if (!response.ok) {
      throw new Error(
        `Helper status request failed: ${response.status} ${await response.text()}`,
      );
    }

    return (await response.json()) as HelperStatus;
  }

  async rpc(method: string, params: Record<string, unknown> = {}): Promise<HelperRpcResponse> {
    const response = await this.fetchWithTimeout(`${this.url}/rpc`, {
      method: 'POST',
      headers: {
        ...this.headers(),
        'content-type': 'application/json',
      },
      body: JSON.stringify({method, params}),
    });

    if (!response.ok) {
      throw new Error(
        `Helper RPC request failed: ${response.status} ${await response.text()}`,
      );
    }

    return (await response.json()) as HelperRpcResponse;
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      return await fetch(url, {...init, signal: controller.signal});
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Helper request timed out after ${this.timeoutMs}ms`);
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  private headers(): Record<string, string> {
    return {authorization: `Bearer ${this.token}`};
  }
}
