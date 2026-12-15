import type { MaybeAccessor } from "@osechi/primitives";
import { onCleanup, untrack } from "solid-js";
import { type StopEvent, stopAfter, type TransitionStop } from "#/src/transition-stop.ts";

const stopWindowMilliseconds = 10;

export type TransitionStopper = { change: () => void };

type Holder = {
  holdTransitions: () => () => void;
  onSchemeWritten: (listener: () => void) => () => void;
};

export function createTransitionStopper(
  { holdTransitions, onSchemeWritten }: Holder,
  keepTransitions: MaybeAccessor<boolean> | undefined,
): TransitionStopper {
  let stop: TransitionStop = stopAfter({ alive: false, keeps: false, stopped: false }, "mount");
  let release: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const apply = (event: StopEvent): void => {
    const keeps =
      event === "change"
        ? untrack(() =>
            typeof keepTransitions === "function" ? keepTransitions() : keepTransitions,
          )
        : stop.keeps;
    const next = stopAfter({ ...stop, keeps: keeps === true }, event);
    if (next.stopped && !stop.stopped) release = holdTransitions();
    if (!next.stopped && stop.stopped) {
      release?.();
      release = undefined;
    }
    clearTimeout(timer);
    timer = next.stopped ? setTimeout(() => apply("settle"), stopWindowMilliseconds) : undefined;
    stop = next;
  };

  const stopListening = onSchemeWritten(() => {
    if (stop.stopped) apply("change");
  });
  onCleanup(() => {
    stopListening();
    apply("unmount");
  });
  return { change: () => apply("change") };
}
