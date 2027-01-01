/** Upper bound on the wait for an idle moment, so that a busy map cannot delay the load forever. */
const IDLE_TIMEOUT_MS = 5000;

export interface Engine {
  readonly loaded: boolean;
  /** Starts the engine once; later calls share the same start. A failed start can be retried. */
  load(): Promise<void>;
  /**
   * Loads the engine in the next idle moment. Without this, the decider would stay on the function:
   * an unloaded engine makes the browser miss the latency target, so nothing would ever load it.
   */
  preloadWhenIdle(): void;
}

const whenIdle = (callback: () => void) => {
  // Safari has no requestIdleCallback.
  if (typeof globalThis.requestIdleCallback === "function") {
    globalThis.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS });
  } else {
    setTimeout(callback, 200);
  }
};

export function createEngine(start: () => Promise<void>): Engine {
  let loaded = false;
  let starting: Promise<void> | undefined;

  const load = () => {
    starting ??= start().then(
      () => {
        loaded = true;
      },
      (error: unknown) => {
        starting = undefined;
        throw error;
      },
    );
    return starting;
  };

  return {
    get loaded() {
      return loaded;
    },
    load,
    preloadWhenIdle() {
      if (starting) return;
      whenIdle(() => {
        load().catch((error: unknown) => console.warn("[execution] engine preload failed", error));
      });
    },
  };
}
