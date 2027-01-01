import type { Estimate, Path, Reason } from "./types";

/** Estimates closer than this count as a tie. */
const TIE = 0.1;

export interface RuleContext {
  targetMs: number;
  fitsInMemory: boolean;
  functionReachable: boolean;
  previous?: Path;
}

type Measures = Pick<Estimate, "latencyMs" | "costUsd">;

/**
 * Routing rule of the project plan (Section 5.3): hard constraints, then the cheaper path that
 * meets the latency target, or the faster one if neither does. Near-ties keep the previous path.
 */
export function choose(
  { browser, serverless }: Record<Path, Measures>,
  { targetMs, fitsInMemory, functionReachable, previous }: RuleContext,
): { path: Path; reason: Reason } {
  if (!functionReachable) return { path: "browser", reason: "unreachable" };
  if (!fitsInMemory) return { path: "serverless", reason: "memory" };

  const browserFeasible = browser.latencyMs <= targetMs;
  const serverlessFeasible = serverless.latencyMs <= targetMs;
  if (browserFeasible !== serverlessFeasible) {
    return { path: browserFeasible ? "browser" : "serverless", reason: "only-feasible" };
  }

  const measure = browserFeasible ? "costUsd" : "latencyMs";
  const b = browser[measure];
  const s = serverless[measure];
  const winner: Path = b <= s ? "browser" : "serverless";
  const tie = Math.abs(b - s) <= TIE * Math.max(b, s);
  if (tie && previous && previous !== winner) return { path: previous, reason: "kept-previous" };
  return { path: winner, reason: browserFeasible ? "cheaper" : "faster" };
}
