import { TLA } from "tla";
import { type TimerSignal, timerWork } from "#/packages/primitives/src/internal-timer-decisions.ts";

type Delay = 1 | 2;

let hook!: "timeout" | "interval" | "idle";
let auto!: boolean;
let delay!: Delay;
let value!: boolean;
let left!: 0 | Delay;
let called = false;
let gone = false;

if (hook === "idle" && !auto) process.exit();
if (left !== (auto ? delay : 0)) process.exit();
if (hook !== "idle" && value !== (hook === "interval" && auto)) process.exit();

const leftAfter = (from: number, signal: TimerSignal, wait: number = delay) => {
  const work = timerWork(from > 0, signal);
  if (work === "none") return from;
  return work === "schedule" ? wait : 0;
};

const setLeft = (next: number, calls = false) => {
  left = next as 0 | Delay;
  if (hook === "interval" && !gone) value = next > 0;
  called = calls;
};

const command = (signal: TimerSignal) => setLeft(gone ? left : leftAfter(left, signal));

export const start = () => {
  if (hook === "idle") return;
  const waited = left;
  command("start");
  if (left !== (waited > 0 || gone ? waited : delay)) {
    throw new Error("aSecondStartKeepsTheFirstWait");
  }
};

export const stop = () => {
  if (hook === "idle") return;
  command("stop");
  if (left !== 0) throw new Error("aStopEndsTheWait");
};

export const toggle = () => {
  if (hook !== "interval") return;
  const ticked = left > 0;
  command("toggle");
  if (!gone && left > 0 === ticked) throw new Error("aToggleTurnsAnIntervalOver");
};

export const changeDelay = () => {
  if (gone) return;
  const waited = left;
  const next = delay === 1 ? 2 : 1;
  delay = next;
  if (hook === "interval") setLeft(leftAfter(left, "retime", next));
  else setLeft(auto ? leftAfter(leftAfter(left, "stop"), "start", next) : left);
  const keeps = hook === "timeout" && !auto;
  const waitsAgain = waited > 0 || hook !== "interval";
  if (left !== (keeps ? waited : waitsAgain ? next : 0)) {
    throw new Error("aChangedDelayStartsWhatFollowsItAgain");
  }
};

export const act = () => {
  if (hook !== "idle") return;
  if (gone) {
    called = false;
    return;
  }
  setLeft(leftAfter(left, "restart"));
  value = false;
  if (left !== delay) throw new Error("anActionStartsTheWaitAgain");
};

export const wait = () => {
  const waited = left;
  if (waited === 0) return;
  const ends = waited === 1;
  if (hook === "idle") {
    value = value || ends;
    setLeft(waited - 1);
    return;
  }
  setLeft(ends && hook === "interval" ? delay : waited - 1, ends);
  if (ends && hook === "timeout" && left !== 0) throw new Error("aTimeoutCallsOnce");
};

const waitAndCall = (signal: TimerSignal) => {
  if (hook === "idle" || left !== 1) return;
  setLeft(leftAfter(hook === "interval" ? delay : 0, signal), true);
  if (left !== (signal === "start" ? delay : 0)) throw new Error("aCallbackHasTheLastWord");
};

export const waitAndStartInTheCallback = () => waitAndCall("start");

export const waitAndStopInTheCallback = () => waitAndCall("stop");

export const dispose = () => {
  if (gone) return;
  gone = true;
  setLeft(leftAfter(left, "stop"));
};

export const anIntervalIsActiveWhileItTicks = () =>
  hook !== "interval" || gone || value === left > 0;

export const aUserWhoIsActiveIsWaitedFor = () => hook !== "idle" || gone || value || left > 0;

export const nothingWaitsAfterDispose = () => !gone || left === 0;

export const aWaitThatFollowsTheDelayFitsIt = () => (!auto && hook === "timeout") || left <= delay;

type Before = { delay: Delay; left: number; value: boolean; called: boolean; gone: boolean };

export const aCallEndsAWait = TLA.always((before: Before) => !called || before.left === 1);

export const aChangedDelayStartsNoStoppedInterval = TLA.always(
  (before: Before) =>
    before.delay === delay || hook !== "interval" || before.left > 0 || left === 0,
);

export const nothingRunsAfterDispose = TLA.always(
  (before: Before) => !before.gone || (!called && left === 0 && before.value === value),
);
