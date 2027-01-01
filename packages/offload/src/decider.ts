import calibrationJson from "./calibration.json";
import {
  browserCostUsd,
  browserLatencyMs,
  R2,
  serverlessCostUsd,
  serverlessLatencyMs,
  warmProbability,
} from "./model";
import { choose } from "./rule";
import type {
  Calibration,
  Decision,
  Device,
  Estimate,
  Network,
  Outcome,
  Path,
  StoragePrices,
  Strategy,
  Work,
} from "./types";

/** Placeholder constants until they are fitted from Experiment 1. */
const DEFAULT_CALIBRATION: Calibration = calibrationJson;
/** Weight of the newest sample in all moving averages. */
const ALPHA = 0.2;
/** How long an unreachable function is avoided before it is tried again. */
const UNREACHABLE_RETRY_MS = 30_000;

export interface DeciderOptions {
  device: Device;
  /** Whether DuckDB-Wasm is ready; read again for every decision */
  engineLoaded: () => boolean;
  strategy?: Strategy;
  targetMs?: number;
  storage?: StoragePrices;
  calibration?: Calibration;
  /** Time without requests after which Knative removes the last instance */
  idleWindowMs?: number;
  /** Uncertainty around the idle window */
  idleMarginMs?: number;
  now?: () => number;
}

export interface Decider {
  decide(template: string, work: Work): Decision;
  /** Reports what happened, so that the next predictions improve. */
  observe(decision: Decision, outcome: Outcome): void;
  /** Reports one of our own requests to storage or to the function. */
  observeTransfer(sample: { rttMs: number; bytes: number; transferMs: number }): void;
}

const average = (old: number, sample: number) => old + ALPHA * (sample - old);

export function createDecider(options: DeciderOptions): Decider {
  const {
    device,
    engineLoaded,
    strategy = "adaptive",
    targetMs = 1000,
    storage = R2,
    calibration = DEFAULT_CALIBRATION,
    idleWindowMs = 90_000,
    idleMarginMs = 15_000,
    now = () => performance.now(),
  } = options;

  let network: Network = { ...calibration.initialNetwork };
  const correction: Record<Path, number> = { browser: 1, serverless: 1 };
  let previous: Path | undefined;
  let lastResponseAt: number | undefined;
  let unreachableAt: number | undefined;

  const estimate = (path: Path, uncorrectedLatencyMs: number, costUsd: number): Estimate => ({
    latencyMs: uncorrectedLatencyMs * correction[path],
    uncorrectedLatencyMs,
    costUsd,
  });

  return {
    decide(template, work) {
      const fit = calibration.scan[template];
      if (!fit) throw new Error(`No calibration for query template "${template}"`);

      const time = now();
      const sinceResponse = lastResponseAt === undefined ? undefined : time - lastResponseAt;
      const pWarm = warmProbability(sinceResponse, idleWindowMs, idleMarginMs);
      const signals = { engineLoaded: engineLoaded(), pWarm, network };
      const input = { work, fit, calibration, device, ...signals };
      const estimates = {
        browser: estimate("browser", browserLatencyMs(input), browserCostUsd(work, storage)),
        serverless: estimate(
          "serverless",
          serverlessLatencyMs(input),
          serverlessCostUsd(input, storage),
        ),
      };

      if (strategy !== "adaptive") {
        const path = strategy === "always-browser" ? "browser" : "serverless";
        return { path, reason: "strategy", estimates, signals };
      }

      const choice = choose(estimates, {
        targetMs,
        fitsInMemory:
          work.scanBytes * calibration.workingSetFactor <=
          device.memoryBytes * calibration.memoryShare,
        functionReachable:
          unreachableAt === undefined || time - unreachableAt >= UNREACHABLE_RETRY_MS,
        previous,
      });
      previous = choice.path;
      return { ...choice, estimates, signals };
    },

    observe({ estimates }, outcome) {
      const { path } = outcome;
      if ("error" in outcome) {
        if (path === "serverless" && outcome.error === "unreachable") unreachableAt = now();
        return;
      }
      if (path === "serverless") {
        lastResponseAt = now();
        unreachableAt = undefined;
      }
      correction[path] = average(
        correction[path],
        outcome.latencyMs / estimates[path].uncorrectedLatencyMs,
      );
    },

    observeTransfer({ rttMs, bytes, transferMs }) {
      network = {
        rttMs: average(network.rttMs, rttMs),
        // A response without a measurable duration says nothing about the bandwidth.
        bytesPerMs:
          bytes > 0 && transferMs > 0
            ? average(network.bytesPerMs, bytes / transferMs)
            : network.bytesPerMs,
      };
    },
  };
}
