import { countedAt, endOf, leftAt, type TimerSettings } from "#/src/timer-span.ts";

type Rest = { phase: "idle" | "paused" | "completed"; at: number; shown: number };

type Run = { phase: "running"; at: number; shown: number; since: number; due: number };

export type TimerState = Rest | Run;

export type TimerStep = (timer: TimerState, now: number, settings: TimerSettings) => TimerState;

function shownAt(time: number, settings: TimerSettings): number {
  const { countdown, start, interval } = settings;
  if (!countdown) return time;
  if (leftAt(time, settings) <= 0) return endOf(settings);
  const ticked = Math.floor(countedAt(time, settings) / interval) * interval;
  return start - ticked;
}

function timeOf(run: Run, now: number, settings: TimerSettings): number {
  const gone = Math.max(0, now - run.since);
  return settings.countdown
    ? Math.max(endOf(settings), run.at - gone)
    : Math.min(endOf(settings), run.at + gone);
}

function dueAfter(time: number, now: number, settings: TimerSettings): number {
  const { interval } = settings;
  const sinceATick = ((countedAt(time, settings) % interval) + interval) % interval;
  const toNextTick = interval - sinceATick;
  return now + Math.min(toNextTick, leftAt(time, settings));
}

function restedAt(phase: Rest["phase"], time: number, settings: TimerSettings): Rest {
  return { phase, at: time, shown: shownAt(time, settings) };
}

function runFrom(time: number, now: number, settings: TimerSettings): TimerState {
  if (leftAt(time, settings) <= 0) return restedAt("completed", time, settings);
  return {
    phase: "running",
    at: time,
    shown: shownAt(time, settings),
    since: now,
    due: dueAfter(time, now, settings),
  };
}

export function idleTimer(settings: TimerSettings): TimerState {
  return restedAt("idle", settings.start, settings);
}

export const reset: TimerStep = (_timer, _now, settings) => idleTimer(settings);

export const restarted: TimerStep = (_timer, now, settings) =>
  runFrom(settings.start, now, settings);

export const started: TimerStep = (timer, now, settings) => {
  if (timer.phase === "running") return timer;
  const ended = timer.phase === "completed" || leftAt(timer.at, settings) <= 0;
  return runFrom(ended ? settings.start : timer.at, now, settings);
};

export const paused: TimerStep = (timer, now, settings) => {
  if (timer.phase !== "running") return timer;
  const time = timeOf(timer, now, settings);
  return restedAt(leftAt(time, settings) <= 0 ? "completed" : "paused", time, settings);
};

export const ticked: TimerStep = (timer, now, settings) =>
  timer.phase === "running" ? runFrom(timeOf(timer, now, settings), now, settings) : timer;

export function changedFrom(before: TimerSettings): TimerStep {
  return (timer, now, settings) => {
    if (settings.start !== before.start || settings.countdown !== before.countdown) {
      return idleTimer(settings);
    }
    if (timer.phase !== "running") return timer;
    const at = timeOf(timer, now, settings);
    return { ...timer, at, since: now, due: dueAfter(at, now, settings) };
  };
}
