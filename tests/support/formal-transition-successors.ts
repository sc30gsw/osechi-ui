import {
  type TransitionRun,
  settledPhase,
  type TransitionStage,
  transitionStart,
  transitionStep,
} from "#/packages/core/src/transition-states.ts";
import type { TransitionPhase } from "#/packages/core/src/transitions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Transition";

const stepOf = {
  delay: "delayEnds",
  "at-once": "settleAtOnce",
  "first-frame": "firstFrame",
  "second-frame": "secondFrame",
  running: "durationEnds",
} as const satisfies Record<Exclude<TransitionStage, "rest">, string>;

const phases = {
  exited: true,
  "pre-entering": true,
  entering: true,
  entered: true,
  "pre-exiting": true,
  exiting: true,
} as const satisfies Record<TransitionPhase, true>;

function runIn(vars: Vars): TransitionRun {
  const phase = stringIn(vars.phase, where);
  const stage = stringIn(vars.stage, where);
  if (!(phase in phases)) throw new Error(`${where}: the code has no phase ${phase}.`);
  if (stage !== "rest" && !(stage in stepOf)) {
    throw new Error(`${where}: the code has no stage ${stage}.`);
  }
  const mounted = booleanIn(vars.mounted, where);
  if (stage === "rest" && phase !== settledPhase(mounted)) {
    throw new Error(`${where}: at rest the code shows ${settledPhase(mounted)}, not ${phase}.`);
  }
  return { phase: phase as TransitionPhase, stage: stage as TransitionStage };
}

export function transitionSuccessors(
  vars: Vars,
  kernel: { start: typeof transitionStart; step: typeof transitionStep } = {
    start: transitionStart,
    step: transitionStep,
  },
): Successor[] {
  const run = runIn(vars);
  const mounted = booleanIn(vars.mounted, where);
  const delayed = booleanIn(vars.delayed, where);
  const instants = {
    enterInstant: booleanIn(vars.enterInstant, where),
    exitInstant: booleanIn(vars.exitInstant, where),
  };
  const instant = (shown: boolean) => (shown ? instants.enterInstant : instants.exitInstant);
  const toggled = kernel.start(run.phase, !mounted, { instant: instant(!mounted), delayed });
  const steps: Successor[] = [
    { label: "toggle", to: { ...vars, ...toggled, mounted: !mounted, calls: [] } },
  ];
  if (run.stage === "rest") {
    return [
      ...steps,
      {
        label: "toggleEnterInstant",
        to: { ...vars, enterInstant: !instants.enterInstant, calls: [] },
      },
      {
        label: "toggleExitInstant",
        to: { ...vars, exitInstant: !instants.exitInstant, calls: [] },
      },
      { label: "toggleDelayed", to: { ...vars, delayed: !delayed, calls: [] } },
    ];
  }
  const { calls, ...next } = kernel.step(run, mounted, instant(mounted));
  return [...steps, { label: stepOf[run.stage], to: { ...vars, ...next, calls: [...calls] } }];
}
