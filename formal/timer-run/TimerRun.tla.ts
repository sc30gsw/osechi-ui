import { TLA } from "tla";
import {
  changedFrom,
  idleTimer,
  paused,
  reset,
  restarted,
  started,
  ticked,
  type TimerState,
  type TimerStep,
} from "#/packages/core/src/timer-states.ts";
import type { TimerSettings } from "#/packages/core/src/timer-span.ts";

type Phase = "idle" | "running" | "paused" | "completed";
type Called = "unmounted" | "none" | "onTick" | "onComplete" | "onTickThenOnComplete";

const forever = 5;

let now = 0;
let changes!: boolean;
let countdown!: boolean;
let start!: 0 | 3;
let target!: -1 | 1 | 4;
let interval!: 1 | 2;
let auto!: boolean;
let phase: Phase = "idle";
let at = 0;
let shown = 0;
let since = 0;
let due = 0;
let called: Called = "unmounted";

const settingsNow = (): TimerSettings => ({
  countdown,
  start,
  target: target === -1 ? undefined : target,
  interval,
});

const become = (timer: TimerState) => {
  phase = timer.phase;
  at = timer.at;
  shown = timer.shown;
  since = timer.phase === "running" ? timer.since : 0;
  due = timer.phase === "running" ? timer.due : 0;
};

const timerNow = (): TimerState =>
  phase === "running" ? { phase, at, shown, since, due } : { phase, at, shown };

const far = 99;

const endNow = () => {
  if (target !== -1) return target;
  return countdown ? 0 : far;
};

const leftOf = (time: number) => (countdown ? time - endNow() : endNow() - time);

const countedOf = (time: number) => (countdown ? start - time : time - start);

const isMounted = () => called !== "unmounted";

const call = (ticks: boolean, was: Phase) => {
  const completes = phase === "completed" && was !== "completed";
  if (ticks) called = completes ? "onTickThenOnComplete" : "onTick";
  else called = completes ? "onComplete" : "none";
};

const demand = (holds: boolean, rule: string) => {
  if (!holds) throw new Error(rule);
};

const aRunKeepsItsTime = (was: { at: number; since: number }) =>
  countedOf(at) === countedOf(was.at) + (now - was.since);

const endsOnlyAtItsEnd = (was: Phase) => {
  if (phase !== "completed" || was === "completed") return;
  demand(leftOf(at) <= 0, "aCompletedTimerReachedItsEnd");
  demand(!countdown || shown === endNow(), "aCompletedCountdownShowsItsEnd");
};

const showsItsTime = () => {
  const wholeIntervals = Math.floor(countedOf(at) / interval) * interval;
  const left = leftOf(at) <= 0 ? endNow() : start - wholeIntervals;
  demand(shown === (countdown ? left : at), "aTimerShowsTheTimeOfItsLastWholeInterval");
};

const plansTheNextTick = (rule: string) => {
  const sinceATick = ((countedOf(at) % interval) + interval) % interval;
  demand(due === now + Math.min(interval - sinceATick, leftOf(at)), rule);
};

const act = (step: TimerStep, ticks = false) => {
  const was = phase;
  become(step(timerNow(), now, settingsNow()));
  call(ticks, was);
  endsOnlyAtItsEnd(was);
};

const runsFrom = (time: number, rule: string) => {
  showsItsTime();
  if (leftOf(time) <= 0) {
    demand(phase === "completed" && at === time, rule);
    return;
  }
  demand(phase === "running" && at === time && since === now, rule);
  plansTheNextTick("aRunPlansItsTickAtTheNextIntervalOrTheEnd");
};

const putBack = (rule: string) => {
  demand(phase === "idle" && at === start, rule);
  showsItsTime();
};

export const mount = () => {
  if (isMounted()) return;
  act(auto ? restarted : (_timer, _now, settings) => idleTimer(settings));
  if (auto) runsFrom(start, "anAutoStartRunsFromTheStart");
  else putBack("aTimerRestsAtItsStart");
};

export const wait = () => {
  if (!isMounted() || now >= forever) return;
  now += 1;
  called = "none";
};

export const tick = () => {
  if (!isMounted() || phase !== "running" || now < due) return;
  const was = { at, since };
  act(ticked, true);
  if (phase === "running") {
    demand(leftOf(at) > 0, "aRunStopsNowhereButAtItsEnd");
    demand(aRunKeepsItsTime(was), "aTickLosesNoTime");
    plansTheNextTick("aRunPlansItsTickAtTheNextIntervalOrTheEnd");
  } else demand(phase === "completed" && at === endNow(), "aRunStopsNowhereButAtItsEnd");
  if (countdown) {
    demand(shown >= at && shown - at < interval, "aCountdownShowsTheTimeLeftRoundedUpToAnInterval");
  } else demand(shown === at, "aStopwatchShowsTheExactTime");
};

export const pressStart = () => {
  if (!isMounted()) return;
  const was = { phase, at, shown, since, due };
  act(started);
  if (was.phase === "running") {
    demand(
      phase === "running" &&
        at === was.at &&
        shown === was.shown &&
        since === was.since &&
        due === was.due,
      "aRunThatIsStartedGoesOn",
    );
    return;
  }
  const isOver = was.phase === "completed" || leftOf(was.at) <= 0;
  runsFrom(isOver ? start : was.at, "aStartGoesOnFromWhereItStopped");
};

export const pressPause = () => {
  if (!isMounted()) return;
  const was = { phase, at, shown, since };
  act(paused);
  if (was.phase !== "running") {
    demand(phase === was.phase && at === was.at && shown === was.shown, "onlyARunIsPaused");
    return;
  }
  if (phase === "paused") demand(aRunKeepsItsTime(was), "aPauseLosesNoTime");
  else demand(phase === "completed", "aPauseStopsTheRun");
  showsItsTime();
};

export const pressReset = () => {
  if (!isMounted()) return;
  act(reset);
  putBack("aResetPutsItBack");
};

export const pressRestart = () => {
  if (!isMounted()) return;
  act(restarted);
  runsFrom(start, "aRestartRunsFromTheStart");
};

const change = (to: () => void) => {
  const before = settingsNow();
  to();
  act(changedFrom(before));
};

export const flipCountdown = () => {
  if (!isMounted() || !changes) return;
  change(() => {
    countdown = !countdown;
  });
  putBack("aNewStartOrDirectionPutsItBack");
};

export const setStart = (to: 0 | 3) => {
  if (!isMounted() || !changes || to === start) return;
  change(() => {
    start = to;
  });
  putBack("aNewStartOrDirectionPutsItBack");
};

const retimed = (to: () => void) => {
  const was = { phase, at, shown, since };
  change(to);
  demand(phase === was.phase && shown === was.shown, "aNewTargetOrIntervalShowsNothingNew");
  if (phase !== "running") return;
  const passed = countdown ? was.at - (now - was.since) : was.at + (now - was.since);
  const kept = countdown ? Math.max(endNow(), passed) : Math.min(endNow(), passed);
  demand(at === kept && since === now, "aNewTargetOrIntervalLosesNoTime");
  plansTheNextTick("aNewTargetOrIntervalPlansTheTickAgain");
};

export const setTarget = (to: -1 | 1 | 4) => {
  if (!isMounted() || !changes || to === target) return;
  retimed(() => {
    target = to;
  });
};

export const setEvery = (to: 1 | 2) => {
  if (!isMounted() || !changes || to === interval) return;
  retimed(() => {
    interval = to;
  });
};

export const theTimeIsNeverNegative = () => at >= 0 && shown >= 0;

export const onlyARunHasATickToCome = () => phase === "running" || (due === 0 && since === 0);

export const aStopwatchWithNoTargetNeverCompletes = () =>
  countdown || target !== -1 || (called !== "onComplete" && called !== "onTickThenOnComplete");

type Before = { phase: Phase; called: Called };

export const itCompletesOnceForEachRun = TLA.always(
  (before: Before) =>
    (called !== "onComplete" && called !== "onTickThenOnComplete") ||
    (before.phase !== "completed" && phase === "completed"),
);
