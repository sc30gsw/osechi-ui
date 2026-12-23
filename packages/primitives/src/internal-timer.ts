import { onCleanup } from "solid-js";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { type TimerSignal, timerWork } from "#/src/internal-timer-decisions.ts";

type Run<Args extends unknown[]> = BrowserCallback<Args, void>;

type Timer<Args extends unknown[]> = BrowserCallback<[signal: TimerSignal, ...args: Args], boolean>;

type Scheduled = { cancel: (() => void) | undefined };

export function oneShotTimer<Args extends unknown[]>(
  run: Run<Args>,
  delay: () => number,
): Timer<Args> {
  return timerOn((scheduled, ...args) => {
    const id = setTimeout(() => {
      scheduled.cancel = undefined;
      run(...args);
    }, delay());
    return () => clearTimeout(id);
  });
}

export function repeatingTimer(run: Run<[]>, period: () => number): Timer<[]> {
  return timerOn(() => {
    const id = setInterval(() => run(), period());
    return () => clearInterval(id);
  });
}

function timerOn<Args extends unknown[]>(
  schedule: BrowserCallback<[scheduled: Scheduled, ...args: Args], () => void>,
): Timer<Args> {
  const scheduled: Scheduled = { cancel: undefined };
  const cancel = () => {
    scheduled.cancel?.();
    scheduled.cancel = undefined;
  };
  onCleanup(cancel);
  return (signal, ...args) => {
    const work = timerWork(scheduled.cancel !== undefined, signal);
    if (work !== "none") cancel();
    if (work === "schedule") scheduled.cancel = schedule(scheduled, ...args);
    return scheduled.cancel !== undefined;
  };
}
