import {
  holdAfter,
  type HoldCall,
  type HoldSignal,
  notHeld,
} from "#/packages/primitives/src/internal-hold-repeat-decisions.ts";

const most = 3;

let repeats!: boolean;
let held = notHeld.held as boolean;
let count = notHeld.count as number;
let waiting: "none" | "delay" | "interval" = "none";
let called: HoldCall[] = [];

const take = (signal: HoldSignal) => {
  const { hold, calls, waits } = holdAfter({ held, count }, signal);
  held = hold.held;
  count = Math.min(hold.count, most);
  waiting = waits;
  return calls;
};

const isCall = (calls: readonly HoldCall[], ...wanted: readonly HoldCall[]) => {
  if (calls.join() !== wanted.join()) throw new Error("eachSignalMakesItsCallsInOrder");
};

const trigger = () => isCall(take({ kind: "triggered", repeats }));
const begin = () => isCall(take({ kind: "start" }), "onStart", "onTrigger");
const end = () => isCall(take({ kind: "stop" }), "onStop");
const fire = () => isCall(take({ kind: "due" }), "onTrigger");

export const start = () => {
  begin();
  trigger();
  called = ["onStart", "onTrigger"];
};

export const startEnding = () => {
  begin();
  end();
  called = ["onStart", "onTrigger", "onStop"];
};

export const startRefused = () => {
  begin();
  end();
  called = ["onStart", "onStop"];
};

export const due = () => {
  if (waiting === "none") return;
  fire();
  trigger();
  called = ["onTrigger"];
};

export const dueEnding = () => {
  if (waiting === "none") return;
  fire();
  end();
  called = ["onTrigger", "onStop"];
};

export const dueRestarting = () => {
  if (waiting === "none") return;
  fire();
  begin();
  trigger();
  called = ["onTrigger", "onStart", "onTrigger"];
};

export const stop = () => {
  const told: HoldCall[] = held ? ["onStop"] : [];
  isCall(take({ kind: "stop" }), ...told);
  called = told;
};

export const option = () => {
  repeats = !repeats;
  called = [];
};

export const aHoldCountsItsRuns = () => held === count > 0 && count >= 0;

export const onlyAHoldWaits = () => waiting === "none" || held;

export const theFirstWaitIsTheDelay = () =>
  waiting === "none" || waiting === (count === 1 ? "delay" : "interval");

type Before = {
  repeats: boolean;
  held: boolean;
  waiting: string;
  called: HoldCall[];
};

/** @always */
export const everyHoldIsToldItsStop = (before: Before) =>
  (!(before.held && !held) || called.includes("onStop")) && (!called.includes("onStop") || !held);

/** @always */
export const aStopIsToldOnlyToAHold = (before: Before) =>
  !(called.length === 1 && called[0] === "onStop") || before.held;

export const aHoldThatRepeatsWaitsForItsNextRun = () =>
  called.at(-1) !== "onTrigger" || (waiting !== "none") === repeats;

/** @always */
export const nothingRunsWithoutAHold = (before: Before) =>
  before.held || !called.includes("onTrigger") || called.includes("onStart");

/** @always */
export const aChangeOfTheOptionsRunsNothing = (before: Before) =>
  before.repeats === repeats || (called.length === 0 && before.waiting === waiting);
