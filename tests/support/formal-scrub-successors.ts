import {
  moveAfter,
  radialMoveAfter,
  resting,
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

export function scrubStarts(): Vars[] {
  return Object.keys(scrubKernels).map((hook) => ({ hook, ...resting, over: false, calls: [] }));
}

export function scrubSuccessors(vars: Vars, kernels: Kernels = scrubKernels): Successor[] {
  const hook = stringIn(vars.hook, where);
  if (!isHook(hook)) throw new Error(`${where}: the code has no hook ${hook}.`);
  if (booleanIn(vars.over, where)) return [];
  const scrub: Scrub = {
    active: booleanIn(vars.active, where),
    waiting: booleanIn(vars.waiting, where),
    ending: booleanIn(vars.ending, where),
  };
  const step = (label: string, signal: ScrubSignal): Successor => {
    const { scrub: next, calls } = kernels[hook](scrub, signal);
    return { label, to: { hook, ...next, over: signal === "disposed", calls: [...calls] } };
  };
  return [
    step("press", "press"),
    ...(scrub.active
      ? [step("move", "move"), step("release", "release"), step("cancel", "cancel")]
      : []),
    ...(scrub.waiting ? [step("frame", "frame")] : []),
    ...(scrub.ending ? [step("settle", "settle")] : []),
    step("elementGone", "gone"),
    step("dispose", "disposed"),
  ];
}
