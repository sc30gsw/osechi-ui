import {
  type Pace,
  paceAfter,
  type PaceSignal,
  type PaceStep,
  type Pacing,
  waits,
} from "#/packages/primitives/src/internal-pace-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Pace";
const wait = 2;
const off = -1;
const pacings = ["debouncedCall", "debouncedValue", "throttle"] as const;
const phases = ["idle", "cooling", "queued", "surplus"] as const;

function oneOf<T extends string>(value: Vars[string], known: readonly T[]): T {
  const held = stringIn(value, where);
  const found = known.find((name) => name === held);
  if (found === undefined) throw new Error(`${where}: the model holds ${held}.`);
  return found;
}

type Kernel = (pacing: Pacing, pace: Pace, signal: PaceSignal) => PaceStep;

export function paceSuccessors(vars: Vars, kernel: Kernel = paceAfter): Successor[] {
  const pacing = oneOf(vars.pacing, pacings);
  const quietIn = numberIn(vars.quietIn, where);
  const limitIn = numberIn(vars.limitIn, where);
  const limit = numberIn(vars.limit, where);
  const age = numberIn(vars.age, where);
  const leading = booleanIn(vars.leading, where);
  const gone = booleanIn(vars.gone, where);
  const pace: Pace = { phase: oneOf(vars.phase, phases), limited: limitIn !== off };
  const debounces = pacing !== "throttle";

  const take = (label: string, signal: PaceSignal, changed: Vars = {}): Successor[] => {
    const step = kernel(pacing, pace, signal);
    const heldBack = waits(pace) && waits(step.pace);
    const started = step.pace.limited && !pace.limited ? limit : limitIn;
    const kept = step.startsQuiet ? wait : quietIn;
    const restarts = debounces ? signal.kind === "called" : step.runs;
    const to = {
      ...vars,
      phase: step.pace.phase,
      quietIn: step.pace.phase === "idle" ? off : kept,
      limitIn: step.pace.limited ? started : off,
      waited: heldBack ? vars.waited : 0,
      age: restarts ? 0 : age,
      ran: step.runs,
      ...changed,
    };
    if (!step.runs || step.pace.phase === "idle") return [{ label, to }];
    const thrown = kernel(pacing, step.pace, { kind: "cancelled" }).pace;
    return [
      { label, to },
      {
        label: label === "call" ? "callThatThrows" : "quietEndsAndThrows",
        to: { ...to, phase: thrown.phase, quietIn: off, limitIn: off, age: wait },
      },
    ];
  };

  const passed = (left: number) => (left === off ? off : left - 1);
  const due = quietIn === 0 || limitIn === 0;
  const time = !due && (age < wait || pace.phase !== "idle");
  const flushes = booleanIn(vars.flushes, where);

  return [
    ...(time
      ? [
          {
            label: "tick",
            to: {
              ...vars,
              quietIn: passed(quietIn),
              limitIn: passed(limitIn),
              waited:
                waits(pace) && limit > 0
                  ? Math.min(numberIn(vars.waited, where) + 1, limit + 1)
                  : 0,
              age: Math.min(age + 1, wait),
              ran: false,
            },
          },
        ]
      : []),
    ...(quietIn === 0 ? take("quietEnds", { kind: "quietEnded" }) : []),
    ...(limitIn === 0 ? take("limitEnds", { kind: "limitEnded" }) : []),
    ...(gone
      ? []
      : [
          ...take("call", { kind: "called", leading, limit: limit > 0 }),
          ...take("leave", { kind: flushes ? "flushed" : "cancelled" }, { gone: true }),
          ...(debounces
            ? [
                ...take("flush", { kind: "flushed" }),
                ...take("cancel", { kind: "cancelled" }),
                { label: "switchLeading", to: { ...vars, leading: !leading, ran: false } },
              ]
            : []),
        ]),
  ];
}
