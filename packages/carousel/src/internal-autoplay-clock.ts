import type { AutoplayEvent } from "#/src/types.ts";

type Turn = {
  readonly playing: boolean;
  readonly waits: boolean;
  readonly index: number;
  readonly delay: number;
};

export function createAutoplayClock(tell: (event: AutoplayEvent) => void) {
  let before: Turn = { playing: false, waits: false, index: 0, delay: 0 };
  let left = 0;
  let startedAt: number | undefined;

  const timeLeft = () =>
    startedAt === undefined ? left : Math.max(0, left - (performance.now() - startedAt));
  const stop = () => {
    if (startedAt === undefined) return;
    left = timeLeft();
    startedAt = undefined;
    tell("autoplay:timerstopped");
  };
  const start = () => {
    startedAt = performance.now();
    tell("autoplay:timerset");
  };

  return {
    stop,
    follow: (turn: Turn) => {
      const starts = turn.playing && !before.playing;
      const stops = !turn.playing && before.playing;
      const isAnew = starts || turn.index !== before.index || turn.delay !== before.delay;
      const runs = turn.playing && !turn.waits;
      before = turn;
      if (starts) tell("autoplay:play");
      if (stops) tell("autoplay:stop");
      if (!runs) stop();
      if (isAnew) left = turn.delay;
      if (runs && (isAnew || startedAt === undefined)) start();
    },
    restart: () => {
      left = before.delay;
      if (startedAt !== undefined) start();
    },
    timeUntilNext: () => (startedAt === undefined ? null : timeLeft()),
  };
}
