import { type Accessor, createEffect, onCleanup } from "solid-js";
import type { createPace } from "#/src/internal-pace.ts";
import type { PacedEffect } from "#/src/types.ts";

export function createPacedEffect<T>(
  pace: ReturnType<typeof createPace>,
  source: Accessor<T>,
  effect: PacedEffect<T>,
  startsOverWith: Accessor<unknown> = () => undefined,
): void {
  const last: { cleanUp: (() => void) | undefined } = { cleanUp: undefined };
  const cleanUp = () => {
    const { cleanUp: owed } = last;
    last.cleanUp = undefined;
    owed?.();
  };
  createEffect(
    () => ({ value: source(), options: startsOverWith(), settings: pace.settings() }),
    (change, before) => {
      if (before !== undefined && before.options !== change.options) pace.cancel();
      pace.call(() => {
        cleanUp();
        last.cleanUp = effect(change.value) ?? undefined;
      }, change.settings);
    },
  );
  onCleanup(cleanUp);
}
