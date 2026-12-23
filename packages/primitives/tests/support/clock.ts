import { onTestFinished, vi } from "vite-plus/test";
import { flush } from "#/tests/support/browser-harness.ts";

export function heldClock(): (ms: number) => void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  return (ms) => {
    flush();
    vi.advanceTimersByTime(ms);
    flush();
  };
}
