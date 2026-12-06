import { isServer } from "@solidjs/web";
import { type Accessor, createMemo, createSignal, type Setter, untrack } from "solid-js";
import { createStateCommand } from "#/src/internal-command.ts";

type Equals<T> = (left: T, right: T) => boolean;

type Update<T> = { changed: boolean; value: T };

type Value<T> = {
  get: Accessor<T>;
  update: (decide: (staged: T) => T) => Update<T>;
};

type Staging<T> = {
  stage: (decide: (staged: T) => T) => Update<T>;
  staged: () => T;
};

type Box<T> = { value: T };

function decided<T>(staged: T, decide: (staged: T) => T, equals: Equals<T>): Update<T> {
  const next = decide(staged);
  return equals(staged, next) ? { changed: false, value: staged } : { changed: true, value: next };
}

function stagingInASignal<T>(
  box: Accessor<Box<T>>,
  setBox: Setter<Box<T>>,
  equals: Equals<T>,
): Staging<T> {
  return {
    staged: () => untrack(box).value,
    stage: (decide) => {
      const update: Update<T> = { changed: false, value: untrack(box).value };
      setBox((staged) => {
        Object.assign(update, decided(staged.value, decide, equals));
        return update.changed ? { value: update.value } : staged;
      });
      return update;
    },
  };
}

function stagingInACell<T>(initial: T, equals: Equals<T>): Staging<T> {
  const cell: Box<T> = { value: initial };
  return {
    staged: () => cell.value,
    stage: (decide) => {
      const update = decided(cell.value, decide, equals);
      cell.value = update.value;
      return update;
    },
  };
}

export function createValue<T>(initial: T, equals: Equals<T> = Object.is): Value<T> {
  const [box, setBox] = createSignal<Box<T>>({ value: initial });
  const { stage, staged } = isServer
    ? stagingInACell(initial, equals)
    : stagingInASignal(box, setBox, equals);
  return {
    get: createMemo(() => box().value, { equals }),
    update: createStateCommand(stage, () => ({ changed: false, value: staged() })),
  };
}
