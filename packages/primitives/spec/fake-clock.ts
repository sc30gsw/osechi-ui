import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type Entry = { due: number; readonly every: number | undefined; readonly run: () => void };

export type FakeClock = {
  readonly advance: (ms: number) => void;
  readonly waits: () => number[];
  readonly restore: () => void;
};

const firstId = 1_000_000;

export function fakeClock(replaced: PrimitiveBrowserEnv["replaced"]): FakeClock {
  const time = { now: 0, nextId: firstId };
  const entries = new Map<number, Entry>();

  const schedule =
    (repeats: boolean) =>
    (run: () => void, ms = 0): number => {
      time.nextId += 1;
      entries.set(time.nextId, { due: time.now + ms, every: repeats ? ms : undefined, run });
      return time.nextId;
    };
  const cancel = (id: number | undefined) => {
    if (id !== undefined) entries.delete(id);
  };
  const fakes = {
    setTimeout: schedule(false),
    clearTimeout: cancel,
    setInterval: schedule(true),
    clearInterval: cancel,
  } as unknown as Pick<
    typeof globalThis,
    "setTimeout" | "clearTimeout" | "setInterval" | "clearInterval"
  >;
  const restores = [
    replaced(window, "setTimeout", fakes.setTimeout),
    replaced(window, "clearTimeout", fakes.clearTimeout),
    replaced(window, "setInterval", fakes.setInterval),
    replaced(window, "clearInterval", fakes.clearInterval),
  ];

  const nextDue = (until: number) =>
    [...entries]
      .filter(([, entry]) => entry.due <= until)
      .toSorted(([, left], [, right]) => left.due - right.due)
      .at(0);

  return {
    advance: (ms) => {
      const until = time.now + ms;
      for (let next = nextDue(until); next !== undefined; next = nextDue(until)) {
        const [id, entry] = next;
        time.now = entry.due;
        if (entry.every === undefined) entries.delete(id);
        else entry.due += entry.every;
        entry.run();
      }
      time.now = until;
    },
    waits: () => [...entries.values()].map((entry) => entry.due - time.now),
    restore: () => {
      for (const restore of restores.toReversed()) restore();
    },
  };
}

export function onAFakeClock(
  env: PrimitiveBrowserEnv,
  check: (clock: FakeClock, passes: (ms: number) => void) => void,
): void {
  const clock = fakeClock(env.replaced);
  try {
    check(clock, (ms) => {
      clock.advance(ms);
      env.flush();
    });
  } finally {
    env.unmount();
    clock.restore();
  }
}
