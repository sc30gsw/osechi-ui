import { createMemo, createRoot, getOwner, isDisposed, onCleanup, untrack } from "solid-js";
import { access, accessUntracked, optionIfLoaded, optionOrLast } from "#/src/internal-access.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import {
  type Pace,
  paceAfter,
  type PaceSignal,
  type Pacing,
  waits,
} from "#/src/internal-pace-decisions.ts";
import type { MaybeAccessor } from "#/src/types.ts";

export type PaceOptions = {
  readonly wait: MaybeAccessor<number>;
  readonly leading?: MaybeAccessor<boolean | undefined>;
  readonly maxWait?: MaybeAccessor<number | undefined>;
  readonly flushOnDispose?: MaybeAccessor<boolean | undefined>;
  readonly onWaitingChange?: (waiting: boolean) => void;
};

export type PaceSettings = {
  readonly wait: number;
  readonly leading: boolean;
  readonly maxWait: number | undefined;
};

type PacedCalls = {
  readonly settings: () => PaceSettings;
  readonly runsAtOnce: (settings: PaceSettings) => boolean;
  readonly call: (run: () => void, settings?: PaceSettings) => void;
  readonly flush: () => void;
  readonly cancel: () => void;
};

type Timer = {
  readonly start: BrowserCallback<[run: () => void, wait: number | undefined], void>;
  readonly stop: BrowserCallback<[], void>;
  readonly running: () => boolean;
};

function timer(): Timer {
  const held: { id: ReturnType<typeof setTimeout> | undefined } = { id: undefined };
  const stop: Timer["stop"] = () => {
    if (held.id === undefined) return;
    clearTimeout(held.id);
    held.id = undefined;
  };
  return {
    start: (run, wait) => {
      stop();
      held.id = setTimeout(() => {
        held.id = undefined;
        run();
      }, wait);
    },
    stop,
    running: () => held.id !== undefined,
  };
}

function createLeaving(): () => boolean {
  const owner = getOwner();
  const child = createRoot(() => getOwner());
  return () => [owner, child].some((each) => each !== null && isDisposed(each));
}

export function createPace(pacing: Pacing, options: PaceOptions): PacedCalls {
  const held: { pace: Pace; run: () => void } = {
    pace: { phase: "idle", limited: false },
    run: () => undefined,
  };
  const quiet = timer();
  const limit = timer();
  const leaving = createLeaving();

  const lastFlushOnDispose = createMemo(() => access(options.flushOnDispose));

  const settingsBy = (
    read: <T>(option: MaybeAccessor<T | undefined>) => T | undefined,
  ): PaceSettings => ({
    wait: accessUntracked(options.wait),
    leading: pacing === "throttle" || (read(options.leading) ?? false),
    maxWait: read(options.maxWait),
  });

  const called = ({ leading, maxWait }: PaceSettings): PaceSignal => ({
    kind: "called",
    leading,
    limit: maxWait !== undefined,
  });

  const stopTimers: BrowserCallback<[], void> = () => {
    if (held.pace.phase === "idle") quiet.stop();
    if (!held.pace.limited) limit.stop();
  };

  const startTimers = (startsQuiet: boolean, read: PaceSettings | undefined) => {
    if (startsQuiet && held.pace.phase !== "idle") {
      quiet.start(() => take({ kind: "quietEnded" }), read?.wait ?? accessUntracked(options.wait));
    }
    if (held.pace.limited && !limit.running()) {
      limit.start(() => take({ kind: "limitEnded" }), read?.maxWait);
    }
  };

  const take: BrowserCallback<[signal: PaceSignal, read?: PaceSettings], void> = (signal, read) => {
    const { pace, runs, startsQuiet } = paceAfter(pacing, held.pace, signal);
    held.pace = pace;
    stopTimers();
    options.onWaitingChange?.(waits(pace));
    const outcome = { returned: false };
    try {
      if (runs) untrack(held.run);
      startTimers(startsQuiet, read);
      outcome.returned = true;
    } finally {
      if (pace.phase !== "idle" && !outcome.returned) take({ kind: "cancelled" });
    }
  };

  const whileHere = createBrowserCommand<[act: BrowserCallback<[], void>], void>(
    (act) => {
      if (!leaving()) act();
    },
    () => undefined,
  );

  const leave: BrowserCallback<[], void> = () => {
    const flushed = paceAfter(pacing, held.pace, { kind: "flushed" });
    held.pace = flushed.pace;
    stopTimers();
    options.onWaitingChange?.(false);
    if (flushed.runs && optionOrLast(() => options.flushOnDispose, lastFlushOnDispose)) {
      queueMicrotask(held.run);
    }
  };

  onCleanup(() => {
    if (held.pace.phase !== "idle") leave();
  });

  return {
    settings: () => settingsBy(accessUntracked),
    runsAtOnce: (read) => paceAfter(pacing, held.pace, called(read)).runs,
    call: (run, read) =>
      whileHere(() => {
        const ready = read ?? settingsBy((option) => optionIfLoaded(() => option));
        held.run = run;
        take(called(ready), ready);
      }),
    flush: () => whileHere(() => take({ kind: "flushed" })),
    cancel: () => whileHere(() => take({ kind: "cancelled" })),
  };
}
