import {
  moveAfter,
  radialMoveAfter,
  type Scrub,
  type ScrubSignal,
} from "#/packages/primitives/src/internal-scrub-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Scrub";

export const scrubKernels = { move: moveAfter, radialMove: radialMoveAfter } as const;

type Kernels = {
  [Hook in keyof typeof scrubKernels]: (
    ...taken: Parameters<(typeof scrubKernels)[Hook]>
  ) => ReturnType<(typeof scrubKernels)[Hook]>;
};

function isHook(name: string): name is keyof typeof scrubKernels {
  return Object.hasOwn(scrubKernels, name);
}

const phases: Readonly<Record<Scrub, true>> = {
  resting: true,
  dragging: true,
  waiting: true,
  ending: true,
};

function isPhase(name: string): name is Scrub {
  return Object.hasOwn(phases, name);
}

export function scrubStarts(): Vars[] {
  return Object.keys(scrubKernels).map((hook) => ({
    hook,
    phase: "resting",
    over: false,
    calls: [],
  }));
}

export function scrubSuccessors(vars: Vars, kernels: Kernels = scrubKernels): Successor[] {
  const hook = stringIn(vars.hook, where);
  if (!isHook(hook)) throw new Error(`${where}: the code has no hook ${hook}.`);
  if (booleanIn(vars.over, where)) return [];
  const phase = stringIn(vars.phase, where);
  if (!isPhase(phase)) throw new Error(`${where}: the code has no phase ${phase}.`);
  const step = (label: string, signal: ScrubSignal): Successor => {
    const { scrub, calls } = kernels[hook](phase, signal);
    return { label, to: { hook, phase: scrub, over: signal === "disposed", calls: [...calls] } };
  };
  return [
    step("press", "press"),
    ...(phase === "dragging" || phase === "waiting"
      ? [step("move", "move"), step("release", "release"), step("cancel", "cancel")]
      : []),
    ...(phase === "waiting" ? [step("frame", "frame")] : []),
    ...(phase === "ending" ? [step("settle", "settle")] : []),
    step("elementGone", "gone"),
    step("dispose", "disposed"),
  ];
}
