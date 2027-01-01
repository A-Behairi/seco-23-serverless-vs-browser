export type Path = "browser" | "serverless";

/** The decider, or one of the two static baselines it is compared with. */
export type Strategy = "adaptive" | "always-browser" | "always-serverless";

/** How much data a query touches, after pruning by the Parquet footers. */
export interface Work {
  /** Bytes the browser has to download, without ranges it already cached */
  fetchBytes: number;
  /** Range requests the browser needs for `fetchBytes` */
  browserRequests: number;
  /** Bytes either engine has to scan */
  scanBytes: number;
  /** Storage reads the function needs */
  serverlessRequests: number;
  resultBytes: number;
}

export interface Device {
  /** Scan time relative to the reference device; 2 means half as fast */
  slowdown: number;
  memoryBytes: number;
}

export interface Network {
  bytesPerMs: number;
  rttMs: number;
}

/** Linear cost of a scan: `fixedMs + msPerMB * MB` */
export interface ScanFit {
  fixedMs: number;
  msPerMB: number;
}

/** Model constants, fitted from Experiment 1. */
export interface Calibration {
  engineDownloadBytes: number;
  engineInitMs: number;
  /** Extra latency of a cold start, as the client sees it */
  coldStartMs: number;
  /** Billed part of a cold start */
  coldInitMs: number;
  /** Memory a query needs per scanned byte */
  workingSetFactor: number;
  /** Share of the device memory a query may use */
  memoryShare: number;
  /** Network assumed until the first request has been measured */
  initialNetwork: Network;
  scan: Record<string, Record<Path, ScanFit>>;
}

/** Storage prices in USD; they are the only difference between the two scenarios. */
export interface StoragePrices {
  perRequest: number;
  egressPerByte: number;
}

export interface Estimate {
  latencyMs: number;
  /** Model output before the online correction, which `observe` learns from */
  uncorrectedLatencyMs: number;
  costUsd: number;
}

export type Reason =
  | "strategy"
  | "unreachable"
  | "memory"
  | "only-feasible"
  | "cheaper"
  | "faster"
  | "kept-previous";

export interface Decision {
  path: Path;
  reason: Reason;
  estimates: Record<Path, Estimate>;
  /** Inputs that change between queries, kept for the telemetry */
  signals: { engineLoaded: boolean; pWarm: number; network: Network };
}

/** What happened on `path`. After a fallback, report the failure and the rerun separately. */
export type Outcome =
  | { path: Path; latencyMs: number }
  | { path: Path; error: "memory" | "timeout" | "unreachable" };
