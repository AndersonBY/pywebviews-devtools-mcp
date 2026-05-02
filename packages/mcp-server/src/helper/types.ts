export interface HelperStatus {
  ok: boolean;
  remoteDebuggingPort?: number;
  windows?: number;
  capabilities?: Record<string, boolean>;
}

export interface HelperRpcResponse {
  ok: boolean;
  [key: string]: unknown;
}
