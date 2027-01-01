import { afterEach, describe, expect, it, vi } from "vitest";
import { createEngine } from "./engine";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Collects idle callbacks so the test decides when the browser is idle. */
function stubIdle() {
  const callbacks: (() => void)[] = [];
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => callbacks.push(callback));
  return () => callbacks.splice(0).forEach((callback) => callback());
}

describe("engine", () => {
  it("preloads only once the browser is idle", async () => {
    const becomeIdle = stubIdle();
    const start = vi.fn(async () => {});
    const engine = createEngine(start);
    engine.preloadWhenIdle();
    expect(start).not.toHaveBeenCalled();
    becomeIdle();
    await engine.load();
    expect(engine.loaded).toBe(true);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("starts once when a query needs the engine before the preload runs", async () => {
    const becomeIdle = stubIdle();
    const start = vi.fn(async () => {});
    const engine = createEngine(start);
    engine.preloadWhenIdle();
    await engine.load();
    becomeIdle();
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("stays unloaded after a failed preload and can try again", async () => {
    const becomeIdle = stubIdle();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const start = vi.fn(async () => {}).mockRejectedValueOnce(new Error("offline"));
    const engine = createEngine(start);
    engine.preloadWhenIdle();
    becomeIdle();
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    expect(engine.loaded).toBe(false);
    await engine.load();
    expect(engine.loaded).toBe(true);
  });
});
