import { type Accessor, createEffect, createSignal } from "solid-js";
import { accessUntracked } from "#/src/internal-access.ts";
import { createPace, type PaceOptions } from "#/src/internal-pace.ts";
import type { Pacing } from "#/src/internal-pace-decisions.ts";
import { createValue } from "#/src/internal-value.ts";
import type { PacedStateRequest, ReadOnce } from "#/src/types.ts";

type Box<T> = { readonly value: T };

type PacedValue<T> = {
  readonly get: Accessor<T>;
  readonly flush: () => void;
  readonly cancel: () => void;
};

export function createPacedState<T>(
  defaultValue: ReadOnce<T>,
  pacing: Pacing,
  options: PaceOptions,
): [value: Accessor<T>, setValue: (next: PacedStateRequest<T>) => void] {
  const state = createValue(accessUntracked(defaultValue));
  const { call } = createPace(pacing, options);
  return [
    state.get,
    (next) =>
      call(() => {
        state.update((staged) =>
          typeof next === "function" ? (next as (current: T) => T)(staged) : next,
        );
      }),
  ];
}

export function createPacedValue<T>(
  value: Accessor<T>,
  pacing: Pacing,
  options: PaceOptions,
): PacedValue<T> {
  const { call, flush, cancel, runsAtOnce } = createPace(pacing, options);
  const followed: { last: Box<T> | undefined } = { last: undefined };
  const [shown, setShown] = createSignal<Box<T>>((held?: Box<T>) => {
    const next = { value: value() };
    if (held === undefined) followed.last = next;
    return held === undefined || runsAtOnce() ? next : held;
  });
  createEffect(value, (next) => {
    if (followed.last !== undefined && Object.is(followed.last.value, next)) return;
    followed.last = { value: next };
    call(() => {
      setShown((held) => (Object.is(held.value, next) ? held : { value: next }));
    });
  });
  return { get: () => shown().value, flush, cancel };
}
