import type { Accessor } from "solid-js";
import { access, accessUntracked } from "#/src/internal-access.ts";
import { createAttachment } from "#/src/internal-attachment.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import type { TimerSignal } from "#/src/internal-timer-decisions.ts";
import { repeatingTimer } from "#/src/internal-timer.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor } from "#/src/types.ts";

export type IntervalOptions = {
  /**
   * Starts the interval once, when the owner's effects first run and `interval` has loaded. This is
   * how to start it at creation. It is read on the server too. Default `false`.
   */
  autoInvoke?: MaybeAccessor<boolean>;
};

export type IntervalReturn = {
  /** Starts the interval. Does nothing while it runs. */
  readonly start: () => void;
  /** Stops the interval. */
  readonly stop: () => void;
  /** Stops the interval while it runs, and starts it otherwise. */
  readonly toggle: () => void;
  /** Whether the interval runs. It keeps its last value once the owner is disposed. */
  readonly active: Accessor<boolean>;
};

/**
 * Calls `callback` every `interval` milliseconds between `start` and `stop`, the first time one
 * interval after `start`. `interval` is live: a change of it while the interval runs starts a full
 * new interval of the new length, and a change while it is stopped starts nothing.
 *
 * Each command decides on the ones before it in the same tick, so `toggle(); toggle()` ends where it
 * started. `active` is `false` on the server and while the page hydrates, and the commands do
 * nothing there or after the owner is disposed, which stops the interval.
 *
 * ```ts
 * const [seconds, setSeconds] = createSignal(0);
 * const { active, toggle } = createInterval(() => setSeconds((passed) => passed + 1), 1000);
 * ```
 */
export function createInterval(
  callback: () => void,
  interval: MaybeAccessor<number>,
  options?: IntervalOptions,
): IntervalReturn {
  const active = createValue(false);
  const timer = repeatingTimer(callback, () => accessUntracked(interval));
  const signal = (asked: TimerSignal) => {
    const running = timer(asked);
    active.update(() => running);
  };
  const send = createBrowserCommand(signal, () => undefined);
  createAttachment(
    () => {
      signal("retime");
      return () => undefined;
    },
    () => access(interval),
  );
  createAttachment(
    () => {
      if (accessUntracked(options?.autoInvoke ?? false)) signal("start");
      return () => undefined;
    },
    () => {
      access(options?.autoInvoke ?? false);
      access(interval);
      return "ready";
    },
  );
  return {
    start: () => send("start"),
    stop: () => send("stop"),
    toggle: () => send("toggle"),
    active: active.get,
  };
}
