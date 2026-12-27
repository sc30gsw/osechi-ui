import type { TableAtomOptions, TableReactivityBindings } from "#/src/internal-table-core.ts";
import {
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  getObserver,
  getOwner,
  latest,
  runWithOwner,
  untrack,
} from "solid-js";

type ReadableAtom<Value> = ReturnType<typeof readable<Value>>;
type Observer<Value> = ((value: Value) => void) | { next?: (value: Value) => void };

function readable<Value>(tracked: () => Value, untracked: () => Value) {
  const owner = getOwner();
  return {
    get: () => {
      const observer = getObserver();
      return observer === null ? untracked() : tracked();
    },
    subscribe: (observer: Observer<Value>) =>
      runWithOwner(owner, () =>
        createRoot((unsubscribe) => {
          createEffect(
            tracked,
            (value) => {
              if (typeof observer === "function") observer(value);
              else observer.next?.(value);
            },
            { defer: true },
          );
          return { unsubscribe };
        }),
      ),
  };
}

function writable<Value>(initial: Value, options?: TableAtomOptions<Value>) {
  const staged = { value: initial };
  const [published, publish] = createSignal({ value: initial });
  const atom: ReadableAtom<Value> = readable(
    () => published().value,
    () => staged.value,
  );
  return {
    ...atom,
    set: (update: Value | ((before: Value) => Value)) => {
      const value =
        typeof update === "function" ? (update as (before: Value) => Value)(staged.value) : update;
      if ((options?.compare ?? Object.is)(staged.value, value)) return;
      staged.value = value;
      publish({ value });
    },
  };
}

export function createSolidReactivity(): TableReactivityBindings {
  return {
    createOptionsStore: false,
    wrapExternalAtoms: false,
    addSubscription: () => undefined,
    schedule: (run) => queueMicrotask(run),
    untrack,
    batch: (run) => run(),
    createReadonlyAtom: (compute, options) =>
      readable(createMemo(compute, { equals: options?.compare, lazy: true }), () =>
        latest(compute),
      ),
    createWritableAtom: writable,
  };
}
