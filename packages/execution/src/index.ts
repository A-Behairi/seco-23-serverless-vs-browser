import { createDecider, type Work } from "@seco23/offload";
import { createEngine } from "./engine";
import type { QueryParams, QueryTemplate, RunOptions } from "./types";

export type * from "./types";

/** `deviceMemory` is missing in Firefox and Safari; assume a small device there. */
const DEFAULT_MEMORY_GB = 2;

const MB = 1e6;
const placeholderWork = (megabytes: number): Work => ({
  fetchBytes: megabytes * MB,
  browserRequests: 2 + Math.ceil(megabytes),
  scanBytes: megabytes * MB,
  serverlessRequests: 2 + Math.ceil(megabytes),
  resultBytes: 20_000,
});

// TODO: estimate from the footer index once the data preparation writes it.
const PLACEHOLDER_WORK: Record<QueryTemplate, Work> = {
  scenes_by_tile_month: placeholderWork(0.4),
  regional_monthly_stats: placeholderWork(6),
  multiyear_stats: placeholderWork(60),
};

// TODO: start DuckDB-Wasm in its Web Worker here.
const engine = createEngine(async () => {
  console.log("[execution] stub: DuckDB-Wasm would load now");
});

const { deviceMemory = DEFAULT_MEMORY_GB } = (globalThis.navigator ?? {}) as {
  deviceMemory?: number;
};

const decider = createDecider({
  // TODO: measure the slowdown with the micro-benchmark in the DuckDB-Wasm worker.
  device: { slowdown: 1, memoryBytes: deviceMemory * 1e9 },
  engineLoaded: () => engine.loaded,
});

/**
 * Runs a query template in the browser or in the serverless function,
 * whichever the offload decider picks.
 */
export async function run(template: QueryTemplate, params: QueryParams, options: RunOptions = {}) {
  const decision = decider.decide(template, PLACEHOLDER_WORK[template]);
  console.log("[execution] run", { template, params, options, decision });

  // TODO: execute on `decision.path` and report the measured latency with `decider.observe`.
  const result = { layers: [], chart: undefined };

  engine.preloadWhenIdle();
  return result;
}
