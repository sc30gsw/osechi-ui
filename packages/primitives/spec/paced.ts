import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type Clock = { readonly pass: (ms: number) => void; readonly running: () => number };

export function onAClock(
  { flush, replaced, unmount }: PrimitiveBrowserEnv,
  run: (clock: Clock) => void,
): void {
  const timers = new Map<number, { at: number; run: () => void }>();
  const time = { now: 0, last: 0 };
  const schedule = (callback: () => void, wait = 0) => {
    time.last += 1;
    timers.set(time.last, { at: time.now + wait, run: callback });
    return time.last;
  };
  const restores = [
    replaced(window, "setTimeout", schedule as unknown as typeof setTimeout),
    replaced(window, "clearTimeout", ((id: number) => {
      timers.delete(id);
    }) as typeof clearTimeout),
  ];
  const pass = (ms: number) => {
    flush();
    const until = time.now + ms;
    for (;;) {
      const [due] = [...timers].toSorted(([, left], [, right]) => left.at - right.at);
      if (due === undefined || due[1].at > until) break;
      time.now = due[1].at;
      timers.delete(due[0]);
      due[1].run();
    }
    time.now = until;
    flush();
  };
  try {
    run({ pass, running: () => timers.size });
    unmount();
  } finally {
    for (const restore of restores) restore();
  }
}
