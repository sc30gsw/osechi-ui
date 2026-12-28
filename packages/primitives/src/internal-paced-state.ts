import { type Accessor, createEffect, createSignal } from "solid-js";
import { sameKeys } from "#/src/internal-equal.ts";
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
  const { settings, runsAtOnce, call, flush, cancel } = createPace(pacing, options);
  const followed: { last?: Box<T>; shown?: Box<T>; ahead?: Box<T> } = {};
  const isChange = (next: T) =>
    followed.last !== undefined && !Object.is(followed.last.value, next);
  const [shown, setShown] = createSignal<Box<T>>(
    () => {
      const next = value();
      followed.shown ??= { value: next };
      followed.ahead = isChange(next) && runsAtOnce(settings()) ? { value: next } : undefined;
      return followed.ahead ?? followed.shown;
    },
    { equals: sameKeys, ownedWrite: true },
  );
  const change = () => {
    const next = value();
    followed.last ??= { value: next };
    return isChange(next) ? { next, settings: settings() } : undefined;
  };
  createEffect(change, (changed) => {
    if (changed === undefined) return;
    const { next } = changed;
    followed.last = { value: next };
    call(() => {
      setShown((held) => {
        followed.shown = held === followed.ahead ? held : { value: next };
        followed.ahead = undefined;
        return followed.shown;
      });
    }, changed.settings);
  });
  return { get: () => shown().value, flush, cancel };
}
