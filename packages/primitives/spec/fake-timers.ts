import { onTestFinished } from "vite-plus/test";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type FakeTimers = {
  readonly delays: () => readonly number[];
  readonly end: () => void;
};

export function fakeTimers({ replaced }: Pick<PrimitiveBrowserEnv, "replaced">): FakeTimers {
  const waiting = new Map<number, { run: () => void; delay: number }>();
  const ids = { last: 0 };
  const schedule = (run: () => void, delay: number) => {
    ids.last += 1;
    waiting.set(ids.last, { run, delay });
    return ids.last;
  };
  const cancel = (id: number) => {
    waiting.delete(id);
  };
  const restores = [
    replaced(globalThis, "setTimeout", schedule as unknown as typeof setTimeout),
    replaced(globalThis, "clearTimeout", cancel as unknown as typeof clearTimeout),
  ];
  onTestFinished(() => {
    for (const restore of restores) restore();
  });
  return {
    delays: () => [...waiting.values()].map(({ delay }) => delay),
    end: () => {
      const ended = [...waiting.values()];
      waiting.clear();
      for (const { run } of ended) run();
    },
  };
}
