import { vi } from "vite-plus/test";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";
import type { CountdownOptions } from "#/src/index.ts";

export const newYear = Date.parse("2026-01-01T00:00:00Z");

export function atNewYear(
  { library, mount, flush, unmount }: PrimitiveBrowserEnv,
  check: (page: {
    counted: (options: CountdownOptions) => {
      calls: string[];
      read: () => readonly [count: number, running: boolean];
      start: () => void;
      stop: () => void;
      reset: () => void;
    };
    passes: (ms: number) => void;
    clockJumps: (ms: number) => void;
  }) => void,
): void {
  vi.useFakeTimers({ now: newYear, toFake: ["setTimeout", "clearTimeout", "Date"] });
  try {
    check({
      counted: (options) => {
        const calls: string[] = [];
        const countdown = mount(() =>
          library.createCountdown({
            ...options,
            onTick: (count) => {
              calls.push(`${count}`);
              options.onTick?.(count);
            },
            onComplete: () => {
              calls.push("complete");
              options.onComplete?.();
            },
          }),
        );
        const then = (command: () => void) => () => {
          command();
          flush();
        };
        return {
          calls,
          read: () => [countdown.count(), countdown.running()],
          start: then(countdown.start),
          stop: then(countdown.stop),
          reset: then(countdown.reset),
        };
      },
      passes: (ms) => {
        vi.advanceTimersByTime(ms);
        flush();
      },
      clockJumps: (ms) => {
        vi.setSystemTime(Date.now() + ms);
      },
    });
  } finally {
    unmount();
    vi.useRealTimers();
  }
}
