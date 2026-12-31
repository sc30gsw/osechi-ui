import { TLA } from "tla";
import {
  type Pace,
  paceAfter,
  type PaceSignal,
  type Pacing,
  waits,
} from "#/packages/primitives/src/internal-pace-decisions.ts";

const wait = 2;
const off = -1;

let pacing!: Pacing;
let leading!: boolean;
let limit!: 0 | 1 | 3;
let flushes!: boolean;
let phase: Pace["phase"] = "idle";
let quietIn = off;
let limitIn = off;
let waited = 0;
let age = wait;
let ran = false;
let gone = false;

if (pacing !== "debouncedCall" && (limit > 0 || flushes)) process.exit();
if (pacing === "throttle" && !leading) process.exit();

const isLimited = () => limitIn !== off;
const paceNow = (): Pace => ({ phase, limited: isLimited() });
const isWaiting = () => phase === "queued" || phase === "surplus";

const take = (signal: PaceSignal, throws = false) => {
  const pace = paceNow();
  const step = paceAfter(pacing, pace, signal);
  const next = throws ? paceAfter(pacing, step.pace, { kind: "cancelled" }).pace : step.pace;
  const restarts = pacing === "throttle" ? step.runs : signal.kind === "called";
  if (next.phase === "idle") quietIn = off;
  else if (step.startsQuiet) quietIn = wait;
  if (!next.limited) limitIn = off;
  else if (!pace.limited) limitIn = limit;
  if (!(waits(pace) && waits(next))) waited = 0;
  if (throws) age = wait;
  else if (restarts && next.phase !== "idle") age = 0;
  phase = next.phase;
  ran = step.runs;
};

export const call = () => {
  if (gone) return;
  const runsAtOnce = leading && phase === "idle";
  const drops = pacing === "debouncedCall" && (phase === "cooling" || phase === "surplus");
  take({ kind: "called", leading, limit: limit > 0 });
  if (ran !== runsAtOnce) throw new Error("onlyALeadingCallWhileIdleRunsAtOnce");
  if (!ran && phase !== (drops ? "surplus" : "queued")) throw new Error("aCallRunsOrWaits");
};

export const callThatThrows = () => {
  if (gone || phase !== "idle" || !leading) return;
  take({ kind: "called", leading, limit: limit > 0 }, true);
};

export const tick = () => {
  if ((age === wait && phase === "idle") || quietIn === 0 || limitIn === 0) return;
  if (quietIn !== off) quietIn -= 1;
  if (limitIn !== off) limitIn -= 1;
  waited = isWaiting() && limit > 0 ? Math.min(waited + 1, limit + 1) : 0;
  age = Math.min(age + 1, wait);
  ran = false;
};

export const quietEnds = () => {
  if (quietIn !== 0) return;
  const queued = phase === "queued";
  take({ kind: "quietEnded" });
  if (ran !== queued) throw new Error("onlyAQueuedCallRunsWhenItIsQuiet");
  if (phase !== (ran && pacing === "throttle" ? "cooling" : "idle")) {
    throw new Error("aThrottleWaitsAgainAfterItRuns");
  }
};

export const quietEndsAndThrows = () => {
  if (quietIn !== 0 || phase !== "queued" || pacing !== "throttle") return;
  take({ kind: "quietEnded" }, true);
};

export const limitEnds = () => {
  if (limitIn !== 0) return;
  const waiting = isWaiting();
  take({ kind: "limitEnded" });
  if (ran !== waiting) throw new Error("theLimitRunsTheCallThatWaits");
  if (isLimited()) throw new Error("aLimitEndsOnce");
};

export const flush = () => {
  if (gone || pacing === "throttle") return;
  const waiting = isWaiting();
  take({ kind: "flushed" });
  if (ran !== waiting) throw new Error("aFlushRunsTheCallThatWaits");
};

export const cancel = () => {
  if (gone || pacing === "throttle") return;
  take({ kind: "cancelled" });
  if (ran !== false) throw new Error("aCancelRunsNothing");
};

export const switchLeading = () => {
  if (gone || pacing === "throttle") return;
  leading = !leading;
  ran = false;
};

export const leave = () => {
  if (gone) return;
  take({ kind: flushes ? "flushed" : "cancelled" });
  gone = true;
};

export const timersRunOnlyWhileItIsNotIdle = () =>
  (quietIn !== off) === (phase !== "idle") && (limitIn === off || phase !== "idle");

export const aCallWaitsNoLongerThanItsLimit = () =>
  !(isWaiting() && limit > 0) || (limitIn !== off && waited <= limit);

export const theWaitIsCountedFromItsStart = () => quietIn === off || quietIn + age === wait;

export const aRunStartsAWaitWithNoCall = () => !ran || phase === "idle" || phase === "cooling";

type Before = Pace & {
  leading: boolean;
  age: number;
  gone: boolean;
};

export const aThrottleRunsAtMostOnceInAWait = TLA.always(
  (before: Before) => !(pacing === "throttle" && ran) || before.age === wait,
);

export const aLeadingCallRunsAtOnce = TLA.always(
  (before: Before) => !(before.phase === "idle" && before.leading && phase !== "idle") || ran,
);

export const nothingRunsOnceItHasLeft = TLA.always((before: Before) => !before.gone || !ran);
