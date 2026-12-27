import { onCleanup, untrack } from "solid-js";
import { optionIfLoaded } from "#/src/internal-access.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import {
  type Hold,
  holdAfter,
  type HoldSignal,
  notHeld,
} from "#/src/internal-hold-repeat-decisions.ts";
import { oneShotTimer } from "#/src/internal-timer.ts";
import type { HoldRepeatOptions } from "#/src/types.ts";

type HeldRepeat = {
  readonly start: () => void;
  readonly stop: () => void;
  readonly drop: () => void;
};

export function createHeldRepeat(onTrigger: () => void, options?: HoldRepeatOptions): HeldRepeat {
  const state: { hold: Hold; wait: number } = { hold: notHeld, wait: 0 };
  const waitsAfter = (count: number) => {
    const delay = optionIfLoaded(() => options?.delay);
    const interval = optionIfLoaded(() => {
      const given = options?.interval;
      return typeof given === "function" ? given(count) : given;
    });
    return delay === undefined || interval === undefined ? undefined : { delay, interval };
  };
  const run: BrowserCallback<[], void> = () => {
    const { hold } = state;
    untrack(onTrigger);
    const lengths = state.hold === hold ? waitsAfter(hold.count + 1) : undefined;
    if (state.hold !== hold) return;
    const { waits } = take({ kind: "triggered", repeats: lengths !== undefined });
    if (lengths && waits !== "none") {
      state.wait = lengths[waits];
      timer("start");
    }
  };
  const due: BrowserCallback<[], void> = () => {
    take({ kind: "due" });
  };
  const timer = oneShotTimer(due, () => state.wait);
  const take = (signal: HoldSignal) => {
    timer("stop");
    const step = holdAfter(state.hold, signal);
    state.hold = step.hold;
    for (const call of step.calls) {
      if (call === "onTrigger") run();
      else untrack(() => options?.[call]?.());
      if (state.hold !== step.hold) break;
    }
    return step;
  };
  const drop = () => {
    timer("stop");
    state.hold = notHeld;
  };
  onCleanup(drop);
  const send = createBrowserCommand(
    (kind: "start" | "stop") => {
      take({ kind });
    },
    () => undefined,
  );
  return { start: () => send("start"), stop: () => send("stop"), drop };
}
