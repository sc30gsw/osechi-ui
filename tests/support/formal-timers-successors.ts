import { type TimerSignal, timerWork } from "#/packages/primitives/src/internal-timer-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Timers";
const delays = [1, 2] as const;

export function timersSuccessors(vars: Vars, workOf = timerWork): Successor[] {
  const hook = stringIn(vars.hook, where);
  const auto = booleanIn(vars.auto, where);
  const delay = numberIn(vars.delay, where);
  const left = numberIn(vars.left, where);
  const gone = booleanIn(vars.gone, where);
  const idle = booleanIn(vars.value, where);
  const isInterval = hook === "interval";
  const isIdle = hook === "idle";

  const after = (from: number, signal: TimerSignal, wait = delay): number => {
    const work = workOf(from > 0, signal);
    if (work === "none") return from;
    return work === "schedule" ? wait : 0;
  };
  const step = (label: string, next: number, changed: Partial<Vars> = {}): Successor => ({
    label,
    to: {
      ...vars,
      left: next,
      value: isInterval && !gone ? next > 0 : idle,
      called: false,
      ...changed,
    },
  });

  const signalOfCommand = { start: "start", stop: "stop", toggle: "toggle" } as const;
  const commands = Object.entries(signalOfCommand)
    .filter(([name]) => !isIdle && (name !== "toggle" || isInterval))
    .map(([name, signal]) => step(name, gone ? left : after(left, signal)));

  const retimed = (wait: number): number => {
    if (isInterval) return after(left, "retime", wait);
    return auto ? after(after(left, "stop"), "start", wait) : left;
  };
  const changes = gone
    ? []
    : delays
        .filter((next) => next !== delay)
        .map((next) => step("changeDelay", retimed(next), { delay: next }));

  const ends = left === 1;
  const running = isInterval ? delay : 0;
  const waits =
    left === 0
      ? []
      : [
          isIdle
            ? step("wait", left - 1, { value: idle || ends })
            : step("wait", ends ? running : left - 1, { called: ends }),
        ];
  const reactions =
    ends && !isIdle
      ? [
          step("waitAndStartInTheCallback", after(running, "start"), { called: true }),
          step("waitAndStopInTheCallback", after(running, "stop"), { called: true }),
        ]
      : [];

  return [
    ...commands,
    ...changes,
    ...(isIdle
      ? [gone ? step("act", left) : step("act", after(left, "restart"), { value: false })]
      : []),
    ...waits,
    ...reactions,
    ...(gone ? [] : [step("dispose", after(left, "stop"), { gone: true, value: idle })]),
  ];
}
