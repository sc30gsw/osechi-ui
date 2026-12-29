export type TimerSettings = {
  countdown: boolean;
  start: number;
  target: number | undefined;
  interval: number;
};

export function endOf({ countdown, target }: TimerSettings): number {
  return target ?? (countdown ? 0 : Number.POSITIVE_INFINITY);
}

export function leftAt(time: number, settings: TimerSettings): number {
  return settings.countdown ? time - endOf(settings) : endOf(settings) - time;
}

export function countedAt(time: number, { countdown, start }: TimerSettings): number {
  return countdown ? start - time : time - start;
}

export function progressOf(shown: number, settings: TimerSettings): number {
  const span = countedAt(endOf(settings), settings);
  if (span <= 0) return leftAt(shown, settings) <= 0 ? 1 : 0;
  return Math.min(1, Math.max(0, countedAt(shown, settings) / span));
}
