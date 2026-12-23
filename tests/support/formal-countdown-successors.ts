import {
  begun,
  changedFrom,
  type Countdown,
  type CountdownSettings,
  type CountdownStep,
  idleCountdown,
  restored,
  started,
  stopped,
  ticked,
} from "#/packages/primitives/src/internal-countdown-decisions.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, type TlaValue, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Countdown";
const forever = 6;
const none = -1;
const invalid = -2;
const targets = { none, invalid, 2: 2, 5: 5 } as const;

function timeOf(value: number): number {
  return value === invalid ? Number.NaN : value;
}

function settingsIn(vars: Vars): CountdownSettings {
  const target = numberIn(vars.target, where);
  return {
    target: target === none ? undefined : timeOf(target),
    from: timeOf(numberIn(vars.from, where)),
    interval: numberIn(vars.interval, where),
    autoStart: booleanIn(vars.auto, where),
  };
}

function countdownIn(vars: Vars): Countdown {
  return {
    count: numberIn(vars.count, where),
    completed: booleanIn(vars.completed, where),
    run: booleanIn(vars.running, where)
      ? {
          end: numberIn(vars.end, where),
          origin: numberIn(vars.origin, where),
          due: numberIn(vars.due, where),
        }
      : undefined,
  };
}

function called(ticks: boolean, completes: boolean): string {
  if (ticks) return completes ? "onTickThenOnComplete" : "onTick";
  return completes ? "onComplete" : "none";
}

export function countdownSuccessors(vars: Vars, tick: CountdownStep = ticked): Successor[] {
  const now = numberIn(vars.now, where);
  const before = countdownIn(vars);

  const taken = (label: string, step: CountdownStep, change: Record<string, TlaValue> = {}) => {
    const next = { ...vars, ...change };
    const after = step(before, now, settingsIn(next));
    return {
      label,
      to: {
        ...next,
        count: after.count,
        completed: after.completed,
        running: after.run !== undefined,
        end: after.run?.end ?? 0,
        origin: after.run?.origin ?? 0,
        due: after.run?.due ?? 0,
        called: called(label === "tick", after.completed && !before.completed),
      },
    };
  };

  if (vars.called === "unmounted") {
    return [
      taken("mount", (_countdown, at, settings) => begun(idleCountdown(settings), at, settings)),
    ];
  }
  const settings = settingsIn(vars);
  const changes = (name: string, values: Readonly<Record<string, number>>) =>
    Object.entries(values)
      .filter(([, value]) => value !== vars[name])
      .map(([label, value]) => taken(`${name}_${label}`, changedFrom(settings), { [name]: value }));
  return [
    ...(now < forever ? [{ label: "wait", to: { ...vars, now: now + 1, called: "none" } }] : []),
    ...(before.run !== undefined && now >= before.run.due ? [taken("tick", tick)] : []),
    taken("start", started),
    taken("stop", stopped),
    taken("reset", restored),
    ...changes("target", targets),
    ...changes("from", { invalid, 0: 0, 3: 3 }),
    ...changes("interval", { 1: 1, 2: 2 }),
  ];
}
