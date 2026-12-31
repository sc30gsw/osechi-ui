import { TLA } from "tla";
import {
  begun,
  changedFrom,
  type Countdown,
  type CountdownSettings,
  type CountdownStep,
  idleCountdown,
  restored,
  started,
  stopped,
  ticked,
} from "#/packages/primitives/src/internal-countdown-decisions.ts";

type Target = -1 | -2 | 2 | 5;
type Start = -2 | 0 | 3;
type Interval = 1 | 2;

const forever = 6;
const none = -1;
const invalid = -2;

let target!: Target;
let from!: Start;
let interval!: Interval;
let auto!: boolean;
let now = 0;
let count!: 0 | 1 | 2 | 3 | 4 | 5 | 6;
let running = false;
let end = 0;
let origin = 0;
let due = 0;
let completed = false;
let called: "unmounted" | "none" | "onTick" | "onComplete" | "onTickThenOnComplete" = "unmounted";

if (count !== (target === none && from === 3 ? 3 : 0)) process.exit();

const timeOf = (value: number) => (value === invalid ? Number.NaN : value);

const settingsNow = (): CountdownSettings => ({
  target: target === none ? undefined : timeOf(target),
  from: timeOf(from),
  interval,
  autoStart: auto,
});

const countdownNow = (): Countdown => ({
  count,
  completed,
  run: running ? { end, origin, due } : undefined,
});

const hold = (next: Countdown, ticks: boolean) => {
  const completes = next.completed && !completed;
  count = next.count as typeof count;
  completed = next.completed;
  running = next.run !== undefined;
  end = next.run?.end ?? 0;
  origin = next.run?.origin ?? 0;
  due = next.run?.due ?? 0;
  if (ticks) called = completes ? "onTickThenOnComplete" : "onTick";
  else called = completes ? "onComplete" : "none";
};

const take = (step: CountdownStep) => hold(step(countdownNow(), now, settingsNow()), false);

const startShown = () => (from === invalid ? 0 : from);

const leftUntil = (time: number) => Math.max(0, time - now);

const timeGiven = () => (target === none ? startShown() : leftUntil(target));

const wholeCount = (left: number) => Math.ceil(left / interval) * interval;

const isLine = (time: number) => (time - origin) % interval === 0;

const tickComesAtTheNextLineOrTheEnd = () =>
  due === Math.min(end, isLine(now + 1) ? now + 1 : now + 2);

const judgeStart = (left: number, wasCompleted: boolean) => {
  if (running !== left > 0) throw new Error("aStartRunsWhileTimeIsLeft");
  if (!running) {
    const isValid = target === none ? from !== invalid : target !== invalid;
    if (completed !== (wasCompleted || isValid)) throw new Error("aStartWithNoTimeLeftCompletes");
    return;
  }
  if (end !== now + left || count !== (target === none ? left : wholeCount(left))) {
    throw new Error("aStartRunsTheTimeThatIsLeft");
  }
  if (origin !== (target === none ? now : target) || !tickComesAtTheNextLineOrTheEnd()) {
    throw new Error("aStartPlansItsFirstTick");
  }
};

export const mount = () => {
  if (called !== "unmounted") return;
  const idle = idleCountdown(settingsNow());
  if (idle.count !== count || idle.completed !== false || idle.run !== undefined) {
    throw new Error("theFirstPageShowsTheStartAndRunsNothing");
  }
  hold(begun(idle, now, settingsNow()), false);
  if (auto) judgeStart(timeGiven(), false);
  else if (running || completed || count !== timeGiven()) {
    throw new Error("itStartsByItselfOnlyWithAutoStart");
  }
};

export const wait = () => {
  if (called === "unmounted" || now >= forever) return;
  now += 1;
  called = "none";
};

export const tick = () => {
  if (!running || now < due) return;
  hold(ticked(countdownNow(), now, settingsNow()), true);
  if (!running) {
    if (!completed) throw new Error("aTickThatEndsTheRunCompletesIt");
    return;
  }
  if (!isLine(end - count)) throw new Error("aTickShowsTheTimeLeftFromALine");
  if (due !== Math.min(end, end - count + interval)) {
    throw new Error("aTickPlansTheLineAfterTheOneItShows");
  }
};

const startWhileRunning = () => {
  const before = { count, end, origin, due };
  take(started);
  if (
    count !== before.count ||
    end !== before.end ||
    origin !== before.origin ||
    due !== before.due
  ) {
    throw new Error("aStartLeavesARunAsItIs");
  }
};

const startAtRest = () => {
  const left = target === none && count > 0 ? count : timeGiven();
  const wasCompleted = completed;
  take(started);
  judgeStart(left, wasCompleted);
};

export const start = () => {
  if (called === "unmounted") return;
  if (running) startWhileRunning();
  else startAtRest();
};

export const stop = () => {
  if (called === "unmounted") return;
  const left = running ? leftUntil(end) : count;
  take(stopped);
  if (count !== left) throw new Error("aStopShowsTheExactTimeLeft");
  if (running) throw new Error("aStopStops");
};

export const reset = () => {
  if (called === "unmounted") return;
  take(restored);
  if (count !== timeGiven()) throw new Error("aResetShowsTheTimeGiven");
  if (running) throw new Error("aResetStops");
};

export const changeTarget = (to: Target) => {
  if (called === "unmounted" || to === target) return;
  const before = settingsNow();
  const left = to === none ? startShown() : leftUntil(to);
  const starts = to !== none && left > 0 && (running || auto);
  const finishes = completed || (to !== none && to !== invalid && left === 0);
  target = to;
  take(changedFrom(before));
  if (running !== starts) throw new Error("aNewTargetGoesOnOnlyIfItRanOrStartsByItself");
  if (count !== (starts ? wholeCount(left) : left)) {
    throw new Error("aNewTargetShowsItsTimeLeft");
  }
  if (completed !== (!starts && finishes)) throw new Error("aNewTargetCompletesOnlyIfItHasPassed");
};

export const changeFrom = (to: Start) => {
  if (called === "unmounted" || to === from) return;
  const before = settingsNow();
  const shown = count;
  from = to;
  take(changedFrom(before));
  if (count !== (running || target !== none ? shown : startShown())) {
    throw new Error("aNewStartShowsOnlyWithNoTargetAndNoRun");
  }
};

export const changeInterval = (to: Interval) => {
  if (called === "unmounted" || to === interval) return;
  const before = settingsNow();
  const shown = count;
  const ran = running;
  interval = to;
  take(changedFrom(before));
  if (count !== shown || running !== ran) throw new Error("aNewIntervalKeepsTheCountAndTheRun");
  if (running && !tickComesAtTheNextLineOrTheEnd())
    throw new Error("aNewIntervalPlansTheNextTickAgain");
};

const isMounted = () => called !== "unmounted";
const hasTicked = () => called === "onTick" || called === "onTickThenOnComplete";
const hasCompleted = () => called === "onComplete" || called === "onTickThenOnComplete";

export const theCountIsNeverNegative = () => count >= 0;

export const aRunHasTimeLeftAndATickToCome = () =>
  !running || (count > 0 && due > 0 && due <= end && completed === false);

export const withATargetARunEndsAtIt = () =>
  !running || target === none || (end === target && origin === target);

export const anInvalidTargetNeitherCountsNorRuns = () =>
  target !== invalid || !isMounted() || (count === 0 && !running);

export const anInvalidTargetNeverCompletes = () => target !== invalid || !hasCompleted();

type Before = {
  target: Target;
  from: Start;
  interval: Interval;
  count: number;
  running: boolean;
  end: number;
  origin: number;
  due: number;
  completed: boolean;
};

export const itCompletesOnceAtZero = TLA.always(
  (before: Before) =>
    !hasCompleted() || (!before.completed && completed && count === 0 && !running),
);

export const anInvalidStartNeverCompletes = TLA.always(
  (before: Before) => target !== none || from !== invalid || before.running || !hasCompleted(),
);

export const itCompletesAgainOnlyOnceItHasRun = TLA.always(
  (before: Before) => !before.completed || completed || running,
);

export const aTickIsTheTimeLeftToTheNearestIntervalAboveZero = TLA.always((before: Before) => {
  const left = leftUntil(before.end);
  return (
    !hasTicked() ||
    (2 * (left - count) <= interval &&
      (2 * (count - left) <= interval || (count <= interval && running)))
  );
});

export const aTickBeforeTheEndNeverFinishesIt = TLA.always(
  (before: Before) => !hasTicked() || now >= before.end || (running && count > 0),
);

export const aTickThatRunsOnPlansALaterOne = () => !hasTicked() || !running || due > now;

export const atItsEndATickStopsIt = TLA.always(
  (before: Before) => !hasTicked() || now < before.end || (!running && count === 0),
);

export const aRunIgnoresCountStart = TLA.always(
  (before: Before) =>
    before.from === from ||
    !before.running ||
    (before.count === count &&
      running &&
      before.end === end &&
      before.origin === origin &&
      before.due === due &&
      before.completed === completed),
);
