import type { TimerSettings } from "#/packages/core/src/timer-span.ts";
import {
  changedFrom,
  idleTimer,
  paused,
  reset,
  restarted,
  started,
  ticked,
  type TimerState,
  type TimerStep,
} from "#/packages/core/src/timer-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const where = "TimerRun";
const forever = 5;
const none = -1;

function settingsIn(vars: Vars): TimerSettings {
  const target = numberIn(vars.target, where);
  return {
    countdown: booleanIn(vars.countdown, where),
    start: numberIn(vars.start, where),
    target: target === none ? undefined : target,
    interval: numberIn(vars.interval, where),
  };
}

function timerIn(vars: Vars): TimerState {
  const phase = stringIn(vars.phase, where) as TimerState["phase"];
  const time = { at: numberIn(vars.at, where), shown: numberIn(vars.shown, where) };
  return phase === "running"
    ? { phase, ...time, since: numberIn(vars.since, where), due: numberIn(vars.due, where) }
    : { phase, ...time };
}

function called(ticks: boolean, completes: boolean): string {
  if (ticks) return completes ? "onTickThenOnComplete" : "onTick";
  return completes ? "onComplete" : "none";
}

export function timerRunSuccessors(vars: Vars, tick: TimerStep = ticked): Successor[] {
  const now = numberIn(vars.now, where);
  const before = timerIn(vars);
  const settings = settingsIn(vars);

  const taken = (
    label: string,
    step: TimerStep,
    change: Record<string, TlaValue> = {},
  ): Successor => {
    const next = { ...vars, ...change };
    const after = step(before, now, settingsIn(next));
    const completes = after.phase === "completed" && before.phase !== "completed";
    return {
      label,
      to: { ...next, since: 0, due: 0, ...after, called: called(label === "tick", completes) },
    };
  };
  const changed = (name: string, values: Readonly<Record<string, number>>) =>
    Object.entries(values)
      .filter(([, value]) => value !== vars[name])
      .map(([label, value]) => taken(`${name}_${label}`, changedFrom(settings), { [name]: value }));

  if (vars.called === "unmounted") {
    return [
      booleanIn(vars.auto, where)
        ? taken("mount", restarted)
        : taken("mount", (_timer, _now, current) => idleTimer(current)),
    ];
  }
  const acts = [
    ...(now < forever ? [{ label: "wait", to: { ...vars, now: now + 1, called: "none" } }] : []),
    ...(before.phase === "running" && now >= before.due ? [taken("tick", tick)] : []),
    taken("press_start", started),
    taken("press_pause", paused),
    taken("press_reset", reset),
    taken("press_restart", restarted),
  ];
  if (!booleanIn(vars.changes, where)) return acts;
  return [
    ...acts,
    taken("countdown_flip", changedFrom(settings), { countdown: !settings.countdown }),
    ...changed("start", { 0: 0, 3: 3 }),
    ...changed("target", { none, 1: 1, 4: 4 }),
    ...changed("interval", { 1: 1, 2: 2 }),
  ];
}
