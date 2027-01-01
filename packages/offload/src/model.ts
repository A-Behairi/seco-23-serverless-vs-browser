import type { Calibration, Device, Network, Path, ScanFit, StoragePrices, Work } from "./types";

const MB = 1e6;
const GB = 1e9;

/** AWS Lambda prices and the function's configured memory (project plan, Section 5.5). */
const LAMBDA = {
  perInvocation: 0.2e-6,
  perGbSecond: 0.0000166667,
  memoryGb: 1.769,
  egressPerByte: 0.09 / GB,
};

/** Scenario A: S3, which charges egress. */
export const S3: StoragePrices = { perRequest: 0.43e-6, egressPerByte: 0.09 / GB };
/** Scenario B: Cloudflare R2, which does not. */
export const R2: StoragePrices = { perRequest: 0.36e-6, egressPerByte: 0 };

const scanMs = (fit: ScanFit, bytes: number) => fit.fixedMs + (fit.msPerMB * bytes) / MB;

/**
 * Probability that the function is still warm: 1 well inside the idle window, 0 well after it,
 * linear in between. Without a response in this session the function is assumed to be cold.
 */
export function warmProbability(
  sinceResponseMs: number | undefined,
  idleWindowMs: number,
  marginMs: number,
): number {
  if (sinceResponseMs === undefined) return 0;
  const p = (idleWindowMs + marginMs - sinceResponseMs) / (2 * marginMs);
  return Math.min(1, Math.max(0, p));
}

export interface ModelInput {
  work: Work;
  fit: Record<Path, ScanFit>;
  calibration: Calibration;
  device: Device;
  network: Network;
  engineLoaded: boolean;
  pWarm: number;
}

/** T_browser = T_engine + T_fetch + T_compute */
export function browserLatencyMs(input: ModelInput): number {
  const { work, fit, calibration, device, network, engineLoaded } = input;
  const engine = engineLoaded
    ? 0
    : calibration.engineDownloadBytes / network.bytesPerMs +
      calibration.engineInitMs * device.slowdown;
  const fetch = work.fetchBytes / network.bytesPerMs + work.browserRequests * network.rttMs;
  return engine + fetch + scanMs(fit.browser, work.scanBytes) * device.slowdown;
}

/** T_serverless = T_network + T_cold + T_exec */
export function serverlessLatencyMs(input: ModelInput): number {
  const { work, fit, calibration, network, pWarm } = input;
  const transfer = network.rttMs + work.resultBytes / network.bytesPerMs;
  return transfer + (1 - pWarm) * calibration.coldStartMs + scanMs(fit.serverless, work.scanBytes);
}

export function browserCostUsd(work: Work, storage: StoragePrices): number {
  return work.browserRequests * storage.perRequest + work.fetchBytes * storage.egressPerByte;
}

export function serverlessCostUsd(input: ModelInput, storage: StoragePrices): number {
  const { work, fit, calibration, pWarm } = input;
  const billedMs = scanMs(fit.serverless, work.scanBytes) + (1 - pWarm) * calibration.coldInitMs;
  return (
    LAMBDA.perInvocation +
    (billedMs / 1000) * LAMBDA.memoryGb * LAMBDA.perGbSecond +
    work.serverlessRequests * storage.perRequest +
    work.resultBytes * LAMBDA.egressPerByte
  );
}
