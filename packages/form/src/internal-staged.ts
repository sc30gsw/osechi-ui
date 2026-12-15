import { createStore, reconcile } from "solid-js";
import { isContainer, tagOf } from "#/src/internal-values.ts";

type Staged<State extends object, View extends object> = {
  read: () => State;
  view: () => View;
  track: () => number;
  write: (patch: Partial<State>) => void;
};

type Mirror<View> = { view: View; revision: number };

const plainTag = "[object Object]";

function freshCopy<Value>(value: Value): Value {
  if (Array.isArray(value)) return value.map(freshCopy) as Value;
  if (!isContainer(value) || tagOf(value) !== plainTag) return value;
  const copy: object = Object.create(Object.getPrototypeOf(value));
  for (const [key, member] of Object.entries(value)) {
    Object.defineProperty(copy, key, {
      value: freshCopy(member),
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  return copy as Value;
}

function changedBy<State extends object>(state: State, patch: Partial<State>): boolean {
  return Object.entries(patch).some(([key, value]) => !Object.is(Reflect.get(state, key), value));
}

export function createStaged<State extends object, View extends object>(
  initial: State,
  viewOf: (state: State) => View,
): Staged<State, View> {
  const cell = { state: initial, revision: 0 };
  const [mirror, setMirror] = createStore<Mirror<View>>({
    view: freshCopy(viewOf(initial)),
    revision: 0,
  });
  return {
    read: () => cell.state,
    view: () => mirror.view,
    track: () => mirror.revision,
    write: (patch) => {
      if (!changedBy(cell.state, patch)) return;
      cell.state = { ...cell.state, ...patch };
      cell.revision += 1;
      setMirror(reconcile({ view: freshCopy(viewOf(cell.state)), revision: cell.revision }, null));
    },
  };
}
