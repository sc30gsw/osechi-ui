import { type Accessor, createEffect, createMemo } from "solid-js";
import type { createPace } from "#/src/internal-pace.ts";
import type { PacedEffect } from "#/src/types.ts";

export function createPacedEffect<T>(
  pace: ReturnType<typeof createPace>,
  source: Accessor<T>,
  effect: PacedEffect<T>,
  startsOverWith: Accessor<unknown> = () => undefined,
): void {
  const held = createMemo<{ readonly value: T }>((before) => {
    const value = source();
    return before !== undefined && Object.is(before.value, value) ? before : { value };
  });
  const last: { cleanUp: (() => void) | undefined } = { cleanUp: undefined };
  const cleanUp = () => {
    const { cleanUp: owed } = last;
    last.cleanUp = undefined;
    owed?.();
  };
  createEffect(
    () => ({ held: held(), options: startsOverWith(), settings: pace.settings() }),
    (change, before) => {
      if (before !== undefined && before.options !== change.options) pace.cancel();
      pace.call(() => {
        cleanUp();
        const returned = effect(change.held.value);
        if (typeof returned === "function") last.cleanUp = returned;
      }, change.settings);
    },
  );
  createEffect(
    () => undefined,
    () => cleanUp,
  );
}
