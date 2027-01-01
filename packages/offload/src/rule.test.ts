import { describe, expect, it } from "vitest";
import { choose, type RuleContext } from "./rule";

const context: RuleContext = { targetMs: 1000, fitsInMemory: true, functionReachable: true };
const at = (latencyMs: number, costUsd: number) => ({ latencyMs, costUsd });

describe("choose", () => {
  it("takes the cheaper path when both meet the target, even if it is slower", () => {
    const estimates = { browser: at(900, 1), serverless: at(100, 2) };
    expect(choose(estimates, context)).toEqual({ path: "browser", reason: "cheaper" });
  });

  it("takes the only path that meets the target, even if it costs more", () => {
    const estimates = { browser: at(1001, 1), serverless: at(1000, 9) };
    expect(choose(estimates, context)).toEqual({ path: "serverless", reason: "only-feasible" });
  });

  it("takes the faster path when neither meets the target", () => {
    const estimates = { browser: at(5000, 1), serverless: at(2000, 9) };
    expect(choose(estimates, context)).toEqual({ path: "serverless", reason: "faster" });
  });

  it("keeps the previous path within 10%, but not beyond", () => {
    const near = { browser: at(100, 91), serverless: at(100, 100) };
    const far = { browser: at(100, 89), serverless: at(100, 100) };
    const previous = { ...context, previous: "serverless" } as const;
    expect(choose(near, previous)).toEqual({ path: "serverless", reason: "kept-previous" });
    expect(choose(far, previous)).toEqual({ path: "browser", reason: "cheaper" });
    expect(choose(near, context)).toEqual({ path: "browser", reason: "cheaper" });
  });

  it("uses the browser when the function is unreachable, even if memory is short", () => {
    const estimates = { browser: at(5000, 1), serverless: at(100, 1) };
    const limits = { ...context, fitsInMemory: false };
    expect(choose(estimates, limits).path).toBe("serverless");
    expect(choose(estimates, { ...limits, functionReachable: false }).path).toBe("browser");
  });
});
