import { isServer } from "@solidjs/web";
import { onCleanup, untrack } from "solid-js";
import { type StopEvent, stopAfter, type TransitionStop } from "#/src/transition-stop.ts";

export type KeepTransitions = boolean | (() => boolean);

function afterTwoFrames(run: () => void): () => void {
  let id = requestAnimationFrame(() => {
    id = requestAnimationFrame(run);
  });
  return () => cancelAnimationFrame(id);
}

export type TransitionStopper = { change: () => void };

type Holder = {
  holdTransitions: () => () => void;
  onSchemeWritten: (listener: () => void) => () => void;
};

export function createTransitionStopper(
  { holdTransitions, onSchemeWritten }: Holder,
  keepTransitions: KeepTransitions | undefined,
): TransitionStopper {
  let stop: TransitionStop = stopAfter({ alive: false, keeps: false, stopped: false }, "mount");
  let release: (() => void) | undefined;
  let cancelFrames: (() => void) | undefined;

  const apply = (event: StopEvent, readsKeeps = true): void => {
    const keeps =
      event === "change" && readsKeeps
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
    cancelFrames?.();
    cancelFrames = next.stopped ? afterTwoFrames(() => apply("settle")) : undefined;
    stop = next;
  };

  const stopListening = onSchemeWritten(() => {
    if (stop.stopped) apply("change", false);
  });
  onCleanup(() => {
    stopListening();
    apply("unmount");
  });
  return {
    change: () => {
      apply(isServer ? "serverChange" : "change");
    },
  };
}
