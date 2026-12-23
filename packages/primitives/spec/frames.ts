import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

export type Frames = {
  readonly pass: (ms: number) => void;
  readonly waiting: () => number;
  readonly restore: () => void;
};

export function heldFrames(replaced: PrimitiveBrowserEnv["replaced"]): Frames {
  const clock = { now: 1_000, lastId: 0 };
  const queue = new Map<number, FrameRequestCallback>();
  const restores = [
    replaced(window, "requestAnimationFrame", (callback) => {
      clock.lastId += 1;
      queue.set(clock.lastId, callback);
      return clock.lastId;
    }),
    replaced(window, "cancelAnimationFrame", (id) => {
      queue.delete(id);
    }),
    replaced(performance, "now", () => clock.now),
  ];
  return {
    pass: (ms) => {
      clock.now += ms;
      const due = [...queue.values()];
      queue.clear();
      for (const callback of due) callback(clock.now);
    },
    waiting: () => queue.size,
    restore: () => {
      for (const restore of restores) restore();
    },
  };
}
