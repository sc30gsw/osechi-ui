import { TLA } from "tla";
import {
  phaseAfter,
  type ScrollPhase,
  type ScrollSignal,
} from "#/packages/primitives/src/internal-scroll-into-view-decisions.ts";

type Progress = 0 | 1 | 2;
type Called = "none" | "onScrollFinish" | "onScrollCancel";

const last = 2;

let phase: ScrollPhase = "idle";
let progress: Progress = 0;
let cancelable!: boolean;
let called: Called = "none";

const take = (signal: ScrollSignal) => {
  const { phase: next, end } = phaseAfter(phase, signal);
  phase = next;
  if (end === undefined) called = "none";
  else called = end === "finished" ? "onScrollFinish" : "onScrollCancel";
};

const isOver = () => phase === "idle";

const start = (firstFrame: "frame" | "lastFrame") => {
  take("cancelled");
  if (!isOver() || called !== "none") throw new Error("aStartEndsTheScrollBeforeItInSilence");
  take("started");
  take(firstFrame);
};

export const startScroll = () => {
  progress = 0;
  start("frame");
  if (phase !== "running" || called !== "none") throw new Error("aStartedScrollRuns");
};

export const startAtOnce = () => {
  progress = last;
  start("lastFrame");
  if (called !== "onScrollFinish") throw new Error("aScrollWithNoDurationFinishesAtOnce");
};

export const nextFrame = () => {
  if (phase === "idle") return;
  const before = phase;
  progress = progress === 0 ? 1 : 2;
  take(progress === last ? "lastFrame" : "frame");
  if (before === "stopping" && !(isOver() && called === "onScrollCancel")) {
    throw new Error("aScrollAnswersTheUserAtTheNextFrame");
  }
  if (before === "running" && isOver() !== (progress === last)) {
    throw new Error("aRunningScrollEndsAtItsTarget");
  }
};

export const userScrolls = () => {
  const before = phase;
  called = "none";
  if (!cancelable) return;
  take("interrupted");
  if (phase !== (before === "running" ? "stopping" : before)) {
    throw new Error("aUserStopsARunningScrollAlone");
  }
};

export const cancelScroll = () => {
  take("cancelled");
  if (!isOver() || called !== "none") throw new Error("aCancelEndsTheScrollInSilence");
};

export const switchCancelable = () => {
  cancelable = !cancelable;
  called = "none";
};

export const aRunningScrollIsNotAtItsTarget = () => phase === "idle" || progress < last;

export const aFinishedScrollIsAtItsTarget = () =>
  called !== "onScrollFinish" || (phase === "idle" && progress === last);

type Before = { phase: ScrollPhase; cancelable: boolean };

export const onlyAUserEndsAScrollWithOnScrollCancel = TLA.always(
  (before: Before) =>
    called !== "onScrollCancel" || (before.phase === "stopping" && phase === "idle"),
);

export const aScrollThatIsNotCancelableIsNotStopped = TLA.always(
  (before: Before) => before.phase !== "running" || phase !== "stopping" || before.cancelable,
);
