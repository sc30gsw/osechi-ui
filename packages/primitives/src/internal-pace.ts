import { onCleanup } from "solid-js";
import { accessUntracked } from "#/src/internal-access.ts";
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

type PacedCalls = {
  readonly call: (run: () => void) => void;
  readonly flush: () => void;
  readonly cancel: () => void;
  readonly runsAtOnce: () => boolean;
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

export function createPace(pacing: Pacing, options: PaceOptions): PacedCalls {
  const held: { pace: Pace; run: () => void } = {
    pace: { phase: "idle", limited: false },
    run: () => undefined,
  };
  const quiet = timer();
  const limit = timer();

  const called = (): PaceSignal => ({
    kind: "called",
    leading: accessUntracked(options.leading) ?? false,
    limit: accessUntracked(options.maxWait) !== undefined,
  });

  const stopTimers: BrowserCallback<[], void> = () => {
    if (held.pace.phase === "idle") quiet.stop();
    if (!held.pace.limited) limit.stop();
  };

  const startTimers = (startsQuiet: boolean) => {
    if (startsQuiet && held.pace.phase !== "idle") {
      quiet.start(() => take({ kind: "quietEnded" }), accessUntracked(options.wait));
    }
    if (held.pace.limited && !limit.running()) {
      limit.start(() => take({ kind: "limitEnded" }), accessUntracked(options.maxWait));
    }
  };

  const runLatest = (opened: boolean) => {
    const outcome = { returned: false };
    try {
      held.run();
      outcome.returned = true;
    } finally {
      if (opened && !outcome.returned) take({ kind: "cancelled" });
    }
  };

  const take: BrowserCallback<[signal: PaceSignal], void> = (signal) => {
    const { pace, runs, startsQuiet } = paceAfter(pacing, held.pace, signal);
    held.pace = pace;
    stopTimers();
    options.onWaitingChange?.(waits(pace));
    if (runs) runLatest(pace.phase !== "idle");
    startTimers(startsQuiet);
  };

  const request = createBrowserCommand(take, () => undefined);

  const leave: BrowserCallback<[], void> = () => {
    const flushed = paceAfter(pacing, held.pace, { kind: "flushed" });
    held.pace = flushed.pace;
    stopTimers();
    if (flushed.runs && accessUntracked(options.flushOnDispose)) queueMicrotask(held.run);
  };

  onCleanup(() => {
    if (held.pace.phase !== "idle") leave();
  });

  return {
    call: (run) => {
      held.run = run;
      request(called());
    },
    flush: () => request({ kind: "flushed" }),
    cancel: () => request({ kind: "cancelled" }),
    runsAtOnce: () => paceAfter(pacing, held.pace, called()).runs,
  };
}
