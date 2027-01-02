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

type StepFrom = {
  readonly phase: TransitionPhase;
  readonly mounted: boolean;
  readonly instant: boolean;
};

const startOf = (mounted: boolean) => (mounted ? "onEnter" : "onExit");
const endOf = (mounted: boolean) => (mounted ? "onEntered" : "onExited");

const steps: Readonly<Record<TransitionStage, (from: StepFrom) => TransitionStep>> = {
  rest: ({ phase }) => ({ phase, stage: "rest", calls: [] }),
  delay: ({ phase, instant }) => ({ phase, stage: stageAfterTheDelay(instant), calls: [] }),
  "at-once": ({ mounted }) => ({
    phase: settledPhase(mounted),
    stage: "rest",
    calls: [startOf(mounted), endOf(mounted)],
  }),
  "first-frame": ({ mounted }) => ({
    phase: mounted ? "pre-entering" : "pre-exiting",
    stage: "second-frame",
    calls: [],
  }),
  "second-frame": ({ mounted }) => ({
    phase: mounted ? "entering" : "exiting",
    stage: "running",
    calls: [startOf(mounted)],
  }),
  running: ({ mounted }) => ({
    phase: settledPhase(mounted),
    stage: "rest",
    calls: [endOf(mounted)],
  }),
};

export function transitionStep(
  { phase, stage }: TransitionRun,
  mounted: boolean,
  instant: boolean,
): TransitionStep {
  return steps[stage]({ phase, mounted, instant });
}
