import { isServer } from "@solidjs/web";
import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import { createStateCommand } from "#/src/internal-command.ts";

type Equals<T> = (left: T, right: T) => boolean;

type Update<T> = { changed: boolean; value: T };

type Value<T> = {
  get: Accessor<T>;
  update: (decide: (staged: T) => T) => Update<T>;
};

function decided<T>(staged: T, decide: (staged: T) => T, equals: Equals<T>): Update<T> {
  const next = decide(staged);
  return equals(staged, next) ? { changed: false, value: staged } : { changed: true, value: next };
}

function createHeldValue<T>(initial: T, equals: Equals<T>): Value<T> {
  const held = { value: initial };
  return {
    get: () => held.value,
    update: createStateCommand(
      (decide: (staged: T) => T) => {
        const update = decided(held.value, decide, equals);
        held.value = update.value;
        return update;
      },
      () => ({ changed: false, value: held.value }),
    ),
  };
}

function createTrackedValue<T>(initial: T, equals: Equals<T>): Value<T> {
  const [box, setBox] = createSignal({ value: initial });
  return {
    get: createMemo(() => box().value, { equals }),
    update: createStateCommand(
      (decide: (staged: T) => T) => {
        const update: Update<T> = { changed: false, value: untrack(box).value };
        setBox((staged) => {
          Object.assign(update, decided(staged.value, decide, equals));
          return update.changed ? { value: update.value } : staged;
        });
        return update;
      },
      () => ({ changed: false, value: untrack(box).value }),
    ),
  };
}

export function createValue<T>(initial: T, equals: Equals<T> = Object.is): Value<T> {
  const tracked = createTrackedValue(initial, equals);
  return isServer ? createHeldValue(initial, equals) : tracked;
}
