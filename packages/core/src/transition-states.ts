import type { TransitionPhase } from "#/src/transitions.ts";

export type TransitionStage =
  | "rest"
  | "delay"
  | "at-once"
  | "first-frame"
  | "second-frame"
  | "running";

export type TransitionRun = {
  readonly phase: TransitionPhase;
  readonly stage: TransitionStage;
};

export type TransitionCall = "onEnter" | "onEntered" | "onExit" | "onExited";

export type TransitionStep = TransitionRun & { readonly calls: readonly TransitionCall[] };

export function settledPhase(mounted: boolean): "entered" | "exited" {
  return mounted ? "entered" : "exited";
}

function stageAfterTheDelay(instant: boolean): "at-once" | "first-frame" {
  return instant ? "at-once" : "first-frame";
}

export function transitionStart(
  phase: TransitionPhase,
  mounted: boolean,
  timing: { readonly instant: boolean; readonly delayed: boolean },
): TransitionRun {
  if (phase === settledPhase(mounted)) return { phase, stage: "rest" };
  return { phase, stage: timing.delayed ? "delay" : stageAfterTheDelay(timing.instant) };
}

export function transitionStep(
  { phase, stage }: TransitionRun,
  mounted: boolean,
  instant: boolean,
): TransitionStep {
  const starts = mounted ? "onEnter" : "onExit";
  const ends = mounted ? "onEntered" : "onExited";
  switch (stage) {
    case "rest":
      return { phase, stage, calls: [] };
    case "delay":
      return { phase, stage: stageAfterTheDelay(instant), calls: [] };
    case "at-once":
      return { phase: settledPhase(mounted), stage: "rest", calls: [starts, ends] };
    case "first-frame":
      return { phase: mounted ? "pre-entering" : "pre-exiting", stage: "second-frame", calls: [] };
    case "second-frame":
      return { phase: mounted ? "entering" : "exiting", stage: "running", calls: [starts] };
    case "running":
      return { phase: settledPhase(mounted), stage: "rest", calls: [ends] };
    default: {
      const exhaustive: never = stage;
      return exhaustive;
    }
  }
}
