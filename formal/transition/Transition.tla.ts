import {
  settledPhase,
  type TransitionCall,
  type TransitionStage,
  transitionStart,
  transitionStep,
} from "#/packages/core/src/transition-states.ts";
import type { TransitionPhase } from "#/packages/core/src/transitions.ts";

let mounted = false;
let phase: TransitionPhase = "exited";
let stage: TransitionStage = "rest";
let calls: TransitionCall[] = [];
let enterInstant = false;
let exitInstant = false;
let delayed = false;

const isInstant = () => (mounted ? enterInstant : exitInstant);

const firstOfAChange = () => (isInstant() ? "at-once" : "first-frame");

const called = (name: TransitionCall) => calls.includes(name);

const ranks: Readonly<Record<TransitionStage, number>> = {
  delay: 0,
  "at-once": 1,
  "first-frame": 1,
  "second-frame": 2,
  running: 3,
  rest: 4,
};

export const toggle = () => {
  const { phase: next, stage: starts } = transitionStart(phase, !mounted, {
    instant: mounted ? exitInstant : enterInstant,
    delayed,
  });
  if (next !== phase) throw new Error("aFlipMovesNothingYet");
  mounted = !mounted;
  stage = starts;
  calls = [];
  if ((stage === "rest") !== (phase === settledPhase(mounted))) {
    throw new Error("aFlipBackToWhatShowsRunsNothing");
  }
  if (stage !== "rest" && stage !== (delayed ? "delay" : firstOfAChange())) {
    throw new Error("aChangeStartsWithItsDelayThenAtOnceOrWithAFrame");
  }
};

const isAt = (at: TransitionStage) => stage === at;

const advance = (from: TransitionStage) => {
  if (stage !== from) return;
  const next = transitionStep({ phase, stage }, mounted, isInstant());
  if (!(ranks[next.stage] > ranks[stage])) throw new Error("eachStepOfAChangeComesCloserToItsEnd");
  phase = next.phase;
  stage = next.stage;
  calls = [...next.calls];
};

/** @fair */
export const delayEnds = () => {
  if (!isAt("delay")) return;
  const before = phase;
  advance("delay");
  if (!isAt(firstOfAChange()) || phase !== before || calls.length > 0) {
    throw new Error("aDelayOnlyWaits");
  }
};

/** @fair */
export const settleAtOnce = () => {
  if (!isAt("at-once")) return;
  advance("at-once");
  if (calls.length !== 2) throw new Error("aChangeAtOnceTellsItsStartAndItsEndOnce");
};

/** @fair */
export const firstFrame = () => {
  if (!isAt("first-frame")) return;
  advance("first-frame");
  if (!isAt("second-frame") || calls.length > 0) throw new Error("aChangeNeedsTwoFrames");
  if (phase !== (mounted ? "pre-entering" : "pre-exiting")) {
    throw new Error("theFirstFrameShowsTheHiddenStyles");
  }
};

/** @fair */
export const secondFrame = () => {
  if (!isAt("second-frame")) return;
  advance("second-frame");
  if (!isAt("running") || calls.length !== 1 || !called(mounted ? "onEnter" : "onExit")) {
    throw new Error("aChangeIsToldAsItStartsToRun");
  }
};

/** @fair */
export const durationEnds = () => {
  if (!isAt("running")) return;
  advance("running");
  if (calls.length !== 1) throw new Error("aChangeTellsItsEndOnce");
};

export const toggleEnterInstant = () => {
  if (stage !== "rest") return;
  enterInstant = !enterInstant;
  calls = [];
};

export const toggleExitInstant = () => {
  if (stage !== "rest") return;
  exitInstant = !exitInstant;
  calls = [];
};

export const toggleDelayed = () => {
  if (stage !== "rest") return;
  delayed = !delayed;
  calls = [];
};

export const aTransitionAtRestShowsWhatMountedSays = () =>
  stage !== "rest" || phase === (mounted ? "entered" : "exited");

export const anInstantSideNeverMoves = () =>
  (!enterInstant || (phase !== "pre-entering" && phase !== "entering")) &&
  (!exitInstant || (phase !== "pre-exiting" && phase !== "exiting"));

export const aHandlerNamesTheSideMountedSays = () =>
  mounted ? !called("onExit") && !called("onExited") : !called("onEnter") && !called("onEntered");

type Before = { phase: TransitionPhase };

/** @always */
export const anEndIsCalledOnlyAfterItsStart = (before: Before) =>
  (!called("onEntered") || before.phase === "entering" || calls[0] === "onEnter") &&
  (!called("onExited") || before.phase === "exiting" || calls[0] === "onExit");

/** @always */
export const anEndIsCalledExactlyWhenThePhaseSettles = (before: Before) =>
  (phase !== before.phase && (phase === "entered" || phase === "exited")) ===
  (called("onEntered") || called("onExited"));

/** @always */
export const aRunningTransitionStartsFromItsHiddenSide = (before: Before) =>
  phase === before.phase ||
  ((phase !== "entering" || before.phase === "pre-entering") &&
    (phase !== "exiting" || before.phase === "pre-exiting"));

/** @always */
export const theChildLeavesOnlyAfterItsExit = (before: Before) =>
  before.phase === "exited" || phase !== "exited" || before.phase === "exiting" || exitInstant;
