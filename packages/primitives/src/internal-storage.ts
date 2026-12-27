import { createEffect, DEV, onCleanup, untrack } from "solid-js";
import { access, accessUntracked, optionIfLoaded } from "#/src/internal-access.ts";
import { inTheBrowser } from "#/src/internal-browser-api.ts";
import {
  type BrowserCallback,
  createBrowserSignal,
  createBrowserValue,
  mapBrowserValue,
} from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { type Held, type StorageSignal, storageStep } from "#/src/internal-storage-decisions.ts";
import type {
  BrowserValue,
  StorageOptions,
  StorageReadOptions,
  StorageRemoveOptions,
  StorageReturn,
  StorageWriteOptions,
} from "#/src/types.ts";

type StorageArea = "localStorage" | "sessionStorage";

type Told<T> = { readonly key: string; readonly value: T | undefined };

type Entry<T> = {
  readonly key: string;
  held: Held<T>;
  show?: (value: T | undefined) => void;
  readonly stop: () => void;
};

type Shown<T> = { readonly entry: Entry<T>; readonly value: BrowserValue<T | undefined> };

const toldAs = {
  localStorage: "osechi-local-storage",
  sessionStorage: "osechi-session-storage",
} as const;

function unlessRefused<R>(
  name: StorageArea,
  use: BrowserCallback<[area: Storage], R>,
  refused: () => R,
): R {
  try {
    return use(window[name]);
  } catch (error) {
    if (DEV)
      console.warn(
        `[osechi] ${name} refused to be read or written. What a hook sets then lives only on this page.`,
        error,
      );
    return refused();
  }
}

function parsedOrAsWritten(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function storedValue<T>(
  name: StorageArea,
  key: string,
  options: Pick<StorageReadOptions<T>, "deserialize">,
): T | undefined {
  const text = unlessRefused(
    name,
    (area) => area.getItem(key),
    () => null,
  );
  if (text === null) return undefined;
  return untrack(() =>
    options.deserialize ? options.deserialize(text) : (parsedOrAsWritten(text) as T),
  );
}

const keepText: BrowserCallback<
  [name: StorageArea, key: string, text: string | undefined],
  void
> = (name, key, text) =>
  unlessRefused(
    name,
    (area) => (text === undefined ? area.removeItem(key) : area.setItem(key, text)),
    () => undefined,
  );

const tellHooks: BrowserCallback<[name: StorageArea, detail: Told<unknown>], void> = (
  name,
  detail,
) => {
  window.dispatchEvent(new CustomEvent(toldAs[name], { detail }));
};

function textOf<T>(value: T, options: Pick<StorageOptions<T>, "serialize">): string {
  return untrack(() => (options.serialize ?? JSON.stringify)(value));
}

export function writeStorage<T>(name: StorageArea, options: StorageWriteOptions<T>): void {
  inTheBrowser(
    () => {
      const { key, value } = options;
      keepText(name, key, value === undefined ? undefined : textOf(value, options));
      tellHooks(name, { key, value });
    },
    () => undefined,
  );
}

export function removeStorage(name: StorageArea, options: StorageRemoveOptions): void {
  writeStorage(name, { key: options.key, value: undefined });
}

export function readStorage<T>(name: StorageArea, options: StorageReadOptions<T>): T | undefined {
  const fallback = () => accessUntracked(options.defaultValue);
  return inTheBrowser(() => {
    const stored = storedValue(name, options.key, options);
    return stored === undefined ? fallback() : stored;
  }, fallback);
}

export function createStorage<T>(
  name: StorageArea,
  options: StorageOptions<T>,
): StorageReturn<T | undefined> {
  const entries = new Map<string, Entry<T>>();
  const committed: { entry?: Entry<T> } = {};
  const read: BrowserCallback<[key: string], T | undefined> = (key) =>
    storedValue(name, key, options);
  const fallback = () => accessUntracked(options.defaultValue);
  const fallbackIfLoaded = () => optionIfLoaded(() => options.defaultValue);
  const followsNow = () => optionIfLoaded(() => options.sync) ?? true;
  const follow: BrowserCallback<[key: string], () => void> = (key) => {
    const hear: BrowserCallback<[value: T | undefined], void> = (value) => {
      keep(key, storageStep({ kind: "hear", value }, fallbackIfLoaded).held);
    };
    return disposeAll([
      watchEvents(window, ["storage"], (event) => {
        const concerns = event.key === key || event.key === null;
        if (!concerns || event.storageArea === null || !followsNow()) return;
        const here = unlessRefused(
          name,
          (area) => area === event.storageArea,
          () => false,
        );
        if (here) hear(read(key));
      }),
      watchEvents(window, [toldAs[name]], (event) => {
        const told = (event as CustomEvent<Told<T>>).detail;
        if (told.key === key && followsNow()) hear(told.value);
      }),
    ]);
  };
  const keep: BrowserCallback<[key: string, held: Held<T>], Entry<T>> = (key, held) => {
    const known = entries.get(key);
    if (known) {
      known.held = held;
      known.show?.(held.value);
      return known;
    }
    const entry: Entry<T> = { key, held, stop: follow(key) };
    entries.set(key, entry);
    return entry;
  };
  const releaseAllBut = (...kept: readonly (Entry<T> | undefined)[]) => {
    for (const entry of entries.values()) {
      if (kept.includes(entry)) continue;
      entry.stop();
      entries.delete(entry.key);
    }
  };
  const entryOf: BrowserCallback<[key: string], Entry<T>> = (key) =>
    entries.get(key) ?? keep(key, storageStep({ kind: "start", value: read(key) }, fallback).held);
  const take: BrowserCallback<[key: string, signal: StorageSignal<T>], void> = (key, signal) => {
    const { held, stores } = storageStep(
      signal,
      signal.kind === "settle" ? fallbackIfLoaded : fallback,
    );
    if (stores === "nothing") {
      keep(key, held);
      return;
    }
    keepText(name, key, stores === "value" ? textOf(held.value as T, options) : undefined);
    keep(key, held);
    tellHooks(name, { key, value: held.value });
  };
  const shown = createBrowserValue<Shown<T> | undefined, string>(
    (deliver, onStop, key) => {
      const entry = entryOf(key);
      releaseAllBut(committed.entry, entry);
      const [value, show] = createBrowserSignal(entry.held.value);
      entry.show = show;
      onStop(() => {
        if (entry.show === show) entry.show = undefined;
      });
      deliver({ entry, value });
    },
    { loadingValue: undefined, config: () => access(options.key) },
  );
  const value = mapBrowserValue(shown, (current) => {
    if (!current) access(options.key);
    const held = current?.value();
    return held === undefined ? access(options.defaultValue) : held;
  });
  createEffect(
    () => {
      value();
      return shown();
    },
    (current) => {
      if (!current) return;
      const { entry } = current;
      committed.entry = entry;
      releaseAllBut(entry);
      const { key, held } = entry;
      take(key, { kind: "settle", held, read: () => read(key) });
    },
  );
  onCleanup(() => releaseAllBut());
  const setValue = createBrowserCommand(
    (next: T | undefined | ((previous: T | undefined) => T | undefined)) => {
      const key = accessUntracked(options.key);
      const updated = () => {
        const { held } = entryOf(key);
        const previous = held.value === undefined ? fallback() : held.value;
        return (next as (previous: T | undefined) => T | undefined)(previous);
      };
      take(key, { kind: "set", value: typeof next === "function" ? untrack(updated) : next });
    },
    () => undefined,
  );
  const removeValue = createBrowserCommand(
    () => take(accessUntracked(options.key), { kind: "remove" }),
    () => undefined,
  );
  return [value, setValue, removeValue];
}
