import { type Accessor, createEffect, createMemo, flush, onCleanup, untrack } from "solid-js";
import { access } from "#/src/internal-access.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { createBrowserCommand, createStateCommand } from "#/src/internal-command.ts";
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
} from "#/src/internal-countdown-decisions.ts";
import { sameKeys, sameValue } from "#/src/internal-equal.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/** Remaining time, split into whole parts. */
export type CountdownFormatted = {
  days: number;
  /** 0 to 23. */
  hours: number;
  /** 0 to 59. */
  minutes: number;
  /** 0 to 59. */
  seconds: number;
  /** 0 to 999. */
  milliseconds: number;
};

/** Each option is live but the callbacks, which are read when they are called. */
export type CountdownOptions = {
  /**
   * The date to count down to. While it is given, `countStart` is not used. A new date moves a
   * running countdown to it, and starts a stopped one unless `autoStart` is `false`. A new date that
   * is past completes it at once, with `autoStart` `false` too. Taking the date away stops the
   * countdown at `countStart`. An invalid date gives a `count` of 0, and neither runs nor completes.
   */
  targetDate?: MaybeAccessor<Date | number | string | null | undefined>;
  /**
   * The milliseconds to count down from when there is no `targetDate`. Default 0, and a negative
   * one is 0. `NaN` gives a `count` of 0, and neither runs nor completes. A change resets `count`
   * unless the countdown is running.
   */
  countStart?: MaybeAccessor<number | undefined>;
  /**
   * The milliseconds between two ticks, at least 1. Default 1000, also for `NaN` and `Infinity`.
   * Ticks to a `targetDate` fall a whole number of intervals before it, so `count` starts rounded up
   * to one.
   */
  interval?: MaybeAccessor<number | undefined>;
  /**
   * Whether it starts by itself, once the owner's effects run or when `targetDate` changes. Default
   * `true` with a `targetDate` and `false` without one.
   */
  autoStart?: MaybeAccessor<boolean | undefined>;
  /**
   * Called when a run ends at 0, after `onTick`, and when a start or a new `targetDate` finds no time
   * left, unless it has been called since the last run. A `stop` or `reset` that leaves 0 does not
   * call it, nor does a run whose last `onTick` gave it another `targetDate` that is still to come.
   */
  onComplete?: () => void;
  /** Called on each tick with the milliseconds left. */
  onTick?: (count: number) => void;
};

export type CountdownReturn = {
  /** The milliseconds left, never less than 0, as of the last tick, command or change of an option. */
  count: Accessor<number>;
  /** `count` split into days, hours, minutes, seconds and milliseconds. */
  formatted: Accessor<CountdownFormatted>;
  running: Accessor<boolean>;
  /**
   * Goes on from `count`, or from `countStart` when it is 0, or to `targetDate`. Does nothing while
   * running. With no time left it completes at once, unless it has completed since it last ran.
   */
  start: () => void;
  /** Stops, and leaves `count` at the exact time left. */
  stop: () => void;
  /** Stops, and puts `count` back to `countStart` or to the time left until `targetDate`. */
  reset: () => void;
};

const longestTimeout = 2_147_483_647;

function settingsOf(options: CountdownOptions): CountdownSettings {
  const date = access(options.targetDate) ?? undefined;
  const interval = access(options.interval) ?? 1000;
  return {
    target: date === undefined ? undefined : new Date(date).getTime(),
    from: Math.max(0, access(options.countStart) ?? 0),
    interval: Number.isFinite(interval) ? Math.max(1, interval) : 1000,
    autoStart: access(options.autoStart) ?? date !== undefined,
  };
}

function callAt(due: number, call: () => void): () => void {
  const left = due - Date.now();
  const waitOn = () => {
    const rest = due - Date.now();
    if (rest > 0) timer.id = setTimeout(waitOn, Math.min(longestTimeout, rest));
    else call();
  };
  const timer = {
    id:
      left > longestTimeout
        ? setTimeout(waitOn, longestTimeout)
        : setTimeout(call, Math.max(0, left)),
  };
  return () => clearTimeout(timer.id);
}

function formattedOf(count: number): CountdownFormatted {
  return {
    days: Math.floor(count / 86_400_000),
    hours: Math.floor((count / 3_600_000) % 24),
    minutes: Math.floor((count / 60_000) % 60),
    seconds: Math.floor((count / 1000) % 60),
    milliseconds: Math.floor(count % 1000),
  };
}

/**
 * Counts down to a date, or from a number of milliseconds. Each tick reads the clock again, so a
 * tab the browser slowed down, or a computer that slept, is right again at the next tick.
 *
 * On the server and while the page hydrates it does not run, and `count` is `countStart`, or 0 with
 * a `targetDate`, since the server's clock would not match the browser's. It reads the clock once
 * the owner's effects run, before the browser paints a page it renders alone. `start`, `stop` and
 * `reset` do nothing during the server render, in a component's body while the page hydrates, and
 * once the owner is disposed. To start it as it is created, set `autoStart`: Solid refuses a write
 * such as `start` in a component's body.
 *
 * While an option loads for the first time, `count` and `formatted` wait for it and `running` is
 * `false`. A command called then throws Solid's `NotReadyError` and changes nothing.
 *
 * `onComplete` and `onTick` run after the countdown has stopped or planned its next tick, so
 * either can call `start`, `stop` or `reset`: `start` in `onComplete` counts `countStart` again.
 *
 * ```tsx
 * const resend = createCountdown({ countStart: 30_000, autoStart: true });
 * return (
 *   <button disabled={resend.running()} onClick={resend.start}>
 *     Send again {resend.running() ? `in ${resend.formatted().seconds}s` : ""}
 *   </button>
 * );
 * ```
 */
export function createCountdown(options: CountdownOptions = {}): CountdownReturn {
  const settings = createMemo(() => settingsOf(options), { equals: sameValue });
  const countdown = createValue<Countdown | undefined>(undefined, sameValue);
  const held: { settings?: CountdownSettings; cancelTick?: () => void } = {};
  onCleanup(() => held.cancelTick?.());

  const tell = createStateCommand<[callback: () => void], void>(
    (callback) => untrack(callback),
    () => undefined,
  );

  const goesOnToAnotherDate = (ended: CountdownSettings) => {
    const target = held.settings?.target;
    if (target === undefined || Object.is(target, ended.target)) return false;
    return (countdown.update((latest) => latest).value?.count ?? 0) > 0;
  };

  const take: BrowserCallback<[step: CountdownStep, current: CountdownSettings], void> = (
    step,
    current,
  ) => {
    const now = Date.now();
    const before: Pick<Countdown, "completed" | "run"> = { completed: false, run: undefined };
    const { value = idleCountdown(current) } = countdown.update((latest) => {
      const staged = latest ?? idleCountdown(current);
      before.completed = staged.completed;
      before.run = staged.run;
      return step(staged, now, current);
    });
    if (value.run !== before.run || step === ticked) {
      held.cancelTick?.();
      if (value.run !== undefined) held.cancelTick = callAt(value.run.due, () => act(ticked));
    }
    if (step === ticked && before.run !== undefined) {
      tell(() => options.onTick?.(value.count));
      flush();
    }
    if (value.completed && !before.completed && !goesOnToAnotherDate(current)) {
      tell(() => options.onComplete?.());
    }
  };

  const act = createBrowserCommand<[step?: CountdownStep], void>(
    (step) => {
      const before = held.settings;
      const current = untrack(settings);
      held.settings = current;
      if (before === undefined) take(begun, current);
      else if (before !== current) take(changedFrom(before), current);
      if (step !== undefined) take(step, current);
    },
    () => undefined,
  );
  createEffect(settings, () => act());

  const count = createMemo(() => (countdown.get() ?? idleCountdown(settings())).count);
  return {
    count,
    formatted: createMemo(() => formattedOf(count()), { equals: sameKeys }),
    running: createMemo(() => countdown.get()?.run !== undefined),
    start: () => act(started),
    stop: () => act(stopped),
    reset: () => act(restored),
  };
}
