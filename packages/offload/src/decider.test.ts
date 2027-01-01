import { describe, expect, it } from "vitest";
import { createDecider, type DeciderOptions } from "./decider";
import { S3 } from "./model";
import type { Work } from "./types";

const TILE = "scenes_by_tile_month";

const work = (megabytes: number, cached = false): Work => ({
  fetchBytes: cached ? 0 : megabytes * 1e6,
  browserRequests: cached ? 0 : 2 + Math.ceil(megabytes),
  scanBytes: megabytes * 1e6,
  serverlessRequests: 2 + Math.ceil(megabytes),
  resultBytes: 20_000,
});

/** A desktop on 4G with the engine loaded, and a clock the test controls. */
function setup(options: Partial<DeciderOptions> = {}) {
  const clock = { ms: 0 };
  const decider = createDecider({
    device: { slowdown: 1, memoryBytes: 8e9 },
    engineLoaded: () => true,
    now: () => clock.ms,
    ...options,
  });
  /** Reports a function response that matches its prediction, so only the warm state changes. */
  const warmUp = () => {
    const decision = decider.decide(TILE, work(0.4));
    const latencyMs = decision.estimates.serverless.uncorrectedLatencyMs;
    decider.observe(decision, { path: "serverless", latencyMs });
  };
  return { decider, clock, warmUp };
}

describe("placement", () => {
  it("runs a small query in the browser when both paths are warm", () => {
    const { decider, warmUp } = setup();
    warmUp();
    expect(decider.decide(TILE, work(0.4))).toMatchObject({ path: "browser", reason: "cheaper" });
  });

  it("stays on the function until the engine is loaded, then moves to the browser", () => {
    let loaded = false;
    const { decider, warmUp } = setup({ engineLoaded: () => loaded });
    expect(decider.decide(TILE, work(0.4))).toMatchObject({ path: "serverless", reason: "faster" });
    warmUp();
    expect(decider.decide(TILE, work(0.4))).toMatchObject({
      path: "serverless",
      reason: "only-feasible",
    });
    loaded = true;
    expect(decider.decide(TILE, work(0.4)).path).toBe("browser");
  });

  it("sends a query that does not fit in memory to the function", () => {
    const { decider } = setup({ device: { slowdown: 1, memoryBytes: 2e9 } });
    expect(decider.decide(TILE, work(300))).toMatchObject({
      path: "serverless",
      reason: "memory",
    });
  });

  it("prefers the function with S3 egress, unless the data is cached", () => {
    const { decider, warmUp } = setup({ storage: S3 });
    warmUp();
    expect(decider.decide(TILE, work(0.4)).path).toBe("serverless");
    expect(decider.decide(TILE, work(0.4, true)).path).toBe("browser");
  });

  it("rejects a template without calibration", () => {
    expect(() => setup().decider.decide("unknown", work(1))).toThrow(/unknown/);
  });
});

describe("static strategies", () => {
  it("ignore the estimates", () => {
    const browser = setup({ strategy: "always-browser" }).decider;
    const serverless = setup({ strategy: "always-serverless" }).decider;
    expect(browser.decide(TILE, work(1000)).path).toBe("browser");
    expect(serverless.decide(TILE, work(0.1)).path).toBe("serverless");
  });
});

describe("learning", () => {
  it("expects a cold start again after the idle window", () => {
    const { decider, clock, warmUp } = setup();
    const pWarm = () => decider.decide(TILE, work(0.4)).signals.pWarm;
    expect(pWarm()).toBe(0);
    warmUp();
    expect(pWarm()).toBe(1);
    clock.ms = 90_000;
    expect(pWarm()).toBe(0.5);
    clock.ms = 105_000;
    expect(pWarm()).toBe(0);
  });

  it("moves a fifth of the way towards the measured latency, for the path that ran", () => {
    const { decider } = setup();
    const first = decider.decide(TILE, work(0.4));
    decider.observe(first, {
      path: "browser",
      latencyMs: 2 * first.estimates.browser.uncorrectedLatencyMs,
    });
    const next = decider.decide(TILE, work(0.4)).estimates;
    expect(next.browser.latencyMs).toBeCloseTo(1.2 * first.estimates.browser.latencyMs);
    expect(next.serverless.latencyMs).toBeCloseTo(first.estimates.serverless.latencyMs);
  });

  it("avoids an unreachable function for 30 s", () => {
    const { decider, clock } = setup({ engineLoaded: () => false });
    const decision = decider.decide(TILE, work(0.4));
    decider.observe(decision, { path: "serverless", error: "unreachable" });
    expect(decider.decide(TILE, work(0.4))).toMatchObject({
      path: "browser",
      reason: "unreachable",
    });
    clock.ms = 30_000;
    expect(decider.decide(TILE, work(0.4)).path).toBe("serverless");
  });

  it("updates bandwidth and round trip from measured requests", () => {
    const { decider } = setup();
    decider.observeTransfer({ rttMs: 100, bytes: 1_000_000, transferMs: 200 });
    decider.observeTransfer({ rttMs: 60, bytes: 0, transferMs: 0 });
    expect(decider.decide(TILE, work(0.4)).signals.network).toEqual({
      bytesPerMs: 3000,
      rttMs: 60,
    });
  });
});
