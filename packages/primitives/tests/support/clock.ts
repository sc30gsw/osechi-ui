import { onTestFinished, vi } from "vite-plus/test";
import { flush } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

export type ClockByHand = {
  now: () => number;
  pass: (ms: number) => void;
  dueAt: () => number | undefined;
  fire: () => void;
  restore: () => void;
};

export function clockByHand(start: number): ClockByHand {
  const clock: { now: number; timer: { id: number; at: number; run: () => void } | undefined } = {
    now: start,
    timer: undefined,
  };
  const ids = { last: 0 };
  const restores = [
    replaced(Date, "now", () => clock.now),
    replaced(globalThis, "setTimeout", (run: () => void, delay: number) => {
      if (clock.timer !== undefined) throw new Error("a second timer was set beside the first.");
      ids.last += 1;
      clock.timer = { id: ids.last, at: clock.now + delay, run };
      return ids.last;
    }),
    replaced(globalThis, "clearTimeout", (id: number | undefined) => {
      if (clock.timer?.id === id) clock.timer = undefined;
    }),
  ];
  const restore = () => {
    for (const undo of restores.splice(0)) undo();
  };
  onTestFinished(restore);
  return {
    now: () => clock.now,
    pass: (ms) => {
      clock.now += ms;
    },
    dueAt: () => clock.timer?.at,
    fire: () => {
      const { timer } = clock;
      if (timer === undefined) throw new Error("no timer is set.");
      clock.timer = undefined;
      timer.run();
    },
    restore,
  };
}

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
