import { vi } from "vite-plus/test";

export const newYear = Date.parse("2026-01-01T00:00:00Z");

export async function onAHeldClock(
  settle: () => void,
  check: (after: (milliseconds: number) => void) => void | Promise<void>,
): Promise<void> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: newYear });
  try {
    await check((milliseconds) => {
      settle();
      vi.advanceTimersByTime(milliseconds);
      settle();
    });
  } finally {
    vi.useRealTimers();
  }
}
