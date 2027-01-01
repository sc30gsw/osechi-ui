import { getOwner, onCleanup } from "solid-js";
import { isNestedUnder } from "#/src/internal-path-text.ts";
import { getPath } from "#/src/internal-paths.ts";
import { type FormFieldSubscriber } from "#/src/types.ts";

type Subscriber = FormFieldSubscriber<unknown>;

type Status = { touched: (path: string) => boolean; dirty: (path: string) => boolean };

type Watchers = {
  add: (path: string, subscriber: Subscriber) => void;
  notifyField: (path: string, previous: unknown, current: unknown) => void;
  notifyChanged: (previous: unknown, current: unknown) => void;
};

export function createWatchers(status: Status, cascades: () => boolean): Watchers {
  const registry = new Map<string, Subscriber[]>();
  const call = (path: string, previous: unknown, current: unknown) => {
    for (const subscriber of registry.get(path) ?? []) {
      subscriber({
        previousValue: getPath(path, previous),
        value: getPath(path, current),
        touched: status.touched(path),
        dirty: status.dirty(path),
      });
    }
  };
  return {
    add: (path, subscriber) => {
      registry.set(path, [...(registry.get(path) ?? []), subscriber]);
      const owner = getOwner();
      if (owner === null) return;
      onCleanup(() => {
        registry.set(
          path,
          (registry.get(path) ?? []).filter((registered) => registered !== subscriber),
        );
      });
    },
    notifyField: (path, previous, current) => {
      const watched = [...registry.keys()].filter(
        (key) => isNestedUnder(path, key) || (cascades() && isNestedUnder(key, path)),
      );
      for (const key of [path, ...watched]) call(key, previous, current);
    },
    notifyChanged: (previous, current) => {
      for (const key of Array.from(registry.keys())) {
        if (getPath(key, previous) !== getPath(key, current)) call(key, previous, current);
      }
    },
  };
}
