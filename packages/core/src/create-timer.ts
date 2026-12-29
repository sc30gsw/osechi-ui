import { isServer } from "@solidjs/web";
import {
  type Accessor,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  untrack,
} from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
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
} from "#/src/timer-states.ts";
import { progressOf, type TimerSettings } from "#/src/timer-span.ts";
import { getTimerValue, parseDuration, type TimerValue } from "#/src/timer-value.ts";

/** @public */
export type TimerOptions = {
  /** The milliseconds a stopwatch counts from, or a countdown has. 0 without it, for a negative one and for one that is not finite. Rounded to a whole number. A change stops the timer and puts it back to the new value. */
  startMs?: MaybeAccessor<number | undefined>;
  /** The milliseconds at which the timer stops and calls `onComplete`. Without it a stopwatch runs on and a countdown ends at 0. A start already there completes at once. Rounded to a whole number. */
  targetMs?: MaybeAccessor<number | undefined>;
  /** Counts down in place of up. A change stops the timer and puts it back to `startMs`. */
  countdown?: MaybeAccessor<boolean | undefined>;
  /** The milliseconds between two ticks, a whole number from 1 to 2147483647. 1000 without it. */
  interval?: MaybeAccessor<number | undefined>;
  /** Starts the timer once the page shows it. It is read once. */
  autoStart?: MaybeAccessor<boolean | undefined>;
  /** Called on each tick, with the time the timer now shows. It is read when it is called. */
  onTick?: (value: TimerValue) => void;
  /** Called when the timer reaches `targetMs`, once for each run, after `onTick`. It is read when it is called. */
  onComplete?: () => void;
};

/** @public */
export type TimerController = {
  /** The time, split into units, as of the last tick or command. A countdown shows `startMs` less each whole `interval` that has passed, and its end once it is there. */
  readonly value: Accessor<TimerValue>;
  readonly running: Accessor<boolean>;
  /** Whether it stopped at a `pause`, so that `start` goes on from there. */
  readonly paused: Accessor<boolean>;
  /** How far `value` is from `startMs` to `targetMs`, 0 to 1. 0 for a stopwatch with no `targetMs`. */
  readonly progress: Accessor<number>;
  /** Goes on from the time it was paused at, or from `startMs` before its first run and once it has completed. Does nothing while it runs. */
  readonly start: () => void;
  readonly pause: () => void;
  /** The same as `start`. */
  readonly resume: () => void;
  /** Stops, and goes back to `startMs`. */
  readonly reset: () => void;
  /** Goes back to `startMs`, and starts. */
  readonly restart: () => void;
};

const longestTimeout = 2_147_483_647;

const mostATimeoutIsEarly = 4;

function timeOfATimeout(due: number): number {
  const now = Date.now();
  return now < due && due - now <= mostATimeoutIsEarly ? due : now;
}

const whole = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) ? Math.round(value) : undefined;

function settingsOf(options: TimerOptions): TimerSettings {
  const interval = access(options.interval) ?? 1000;
  return {
    countdown: access(options.countdown) ?? false,
    start: Math.max(0, whole(access(options.startMs)) ?? 0),
    target: whole(access(options.targetMs)),
    interval: Number.isNaN(interval)
      ? 1000
      : Math.min(longestTimeout, Math.max(1, Math.round(interval))),
  };
}

const sameSettings = (left: TimerSettings, right: TimerSettings) =>
  left.countdown === right.countdown &&
  left.start === right.start &&
  left.target === right.target &&
  left.interval === right.interval;

/**
 * Counts up or down, and can be paused, resumed and restarted. Give what it returns to a `Timer` as
 * `controller`, or read it in JSX of your own. Each tick reads the clock again, so a tab the
 * browser slowed down, or a computer that slept, is right again at the next tick.
 *
 * On the server it shows `startMs` and does not run. The commands do nothing there and once the
 * owner is disposed. To start it as it is created, set `autoStart`: Solid refuses a write such as
 * `start` in a component's body. A command called in an event handler shows after the handler, as
 * every write does in Solid. A handler that changes an option and then calls `start` calls `flush`
 * from `solid-js` between the two: `start` reads the options as they were, and a change of
 * `startMs` or `countdown` stops the timer.
 *
 * ```tsx
 * const timer = createTimer({ countdown: true, startMs: 60_000 });
 * return (
 *   <button onClick={() => (timer.running() ? timer.pause() : timer.start())}>
 *     {timer.running() ? "Pause" : "Start"} ({timer.value().minutes}:{timer.value().seconds})
 *   </button>
 * );
 * ```
 * @public
 */
export function createTimer(options: TimerOptions = {}): TimerController {
  const settings = createMemo(() => settingsOf(options), { equals: sameSettings });
  const [held, setHeld] = createSignal<TimerState | undefined>(undefined);
  const page: { settings?: TimerSettings; tick?: ReturnType<typeof setTimeout> } = {};
  const owner = { live: !isServer };
  onCleanup(() => {
    owner.live = false;
    clearTimeout(page.tick);
  });

  const take = (step: TimerStep, current: TimerSettings, now = Date.now()) => {
    let before = idleTimer(current);
    let after = before;
    setHeld((staged) => {
      before = staged ?? before;
      after = step(before, now, current);
      return after;
    });
    if (after === before) return;
    clearTimeout(page.tick);
    if (after.phase === "running") {
      const { due } = after;
      const delay = Math.max(0, due - Date.now());
      page.tick = setTimeout(() => act(ticked, timeOfATimeout(due)), delay);
    }
    if (step === ticked) untrack(() => options.onTick?.(getTimerValue(after.shown)));
    if (owner.live && after.phase === "completed" && before.phase !== "completed") {
      untrack(() => options.onComplete?.());
    }
  };

  const act = (step?: TimerStep, now?: number) => {
    if (!owner.live) return;
    const known = page.settings;
    const current = untrack(settings);
    page.settings = current;
    if (known === undefined) {
      take(untrack(() => access(options.autoStart)) ? restarted : reset, current);
    } else if (known !== current) take(changedFrom(known), current);
    if (step !== undefined) take(step, current, now);
  };
  createEffect(settings, () => act());

  const state = createMemo(() => held() ?? idleTimer(settings()));
  const shown = createMemo(() => state().shown);
  const start = () => act(started);
  return {
    value: createMemo(() => getTimerValue(shown())),
    running: createMemo(() => state().phase === "running"),
    paused: createMemo(() => state().phase === "paused"),
    progress: createMemo(() => progressOf(shown(), settings())),
    start,
    pause: () => act(paused),
    resume: start,
    reset: () => act(reset),
    restart: () => act(restarted),
  };
}

createTimer.parse = parseDuration;
