import { getOwner, onCleanup } from "solid-js";
import { type Timing, timingAfter, type TimingEvent } from "#/src/internal-timing.ts";

export type Lifetime = {
  readonly disposed: () => boolean;
  readonly watch: (stop: () => void) => void;
};

export type TimingHost<State extends { readonly timing: Timing }> = {
  readonly read: () => State;
  readonly published: () => State;
  readonly stage: (patch: { timing: Timing }) => void;
  readonly write: (patch: { timing: Timing }) => void;
};

export function createLifetime(): Lifetime {
  const state = { disposed: false };
  return {
    disposed: () => state.disposed,
    watch: (stop) => {
      const owner = getOwner();
      if (owner === null) return;
      onCleanup(() => {
        state.disposed = true;
        stop();
      });
    },
  };
}

export function advanceTiming<State extends { readonly timing: Timing }>(
  staged: TimingHost<State>,
  lifetime: Lifetime,
  event: TimingEvent,
  seesSame: (shown: Timing, next: Timing) => boolean,
  unseen = false,
): boolean {
  if (lifetime.disposed()) return false;
  const step = timingAfter(staged.read().timing, event);
  const patch = { timing: step.timing };
  if (unseen || seesSame(staged.published().timing, step.timing)) staged.stage(patch);
  else staged.write(patch);
  return step.current;
}
