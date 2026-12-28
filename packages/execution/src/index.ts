import type { QueryParams, QueryTemplate, RunOptions } from "./types";

export type * from "./types";

/**
 * Runs a query template in the browser or in the serverless function,
 * whichever the offload decider picks.
 */
export async function run(template: QueryTemplate, params: QueryParams, options: RunOptions = {}) {
  console.log("[execution] run", { template, params, options });
  return { layers: [], chart: undefined };
}
