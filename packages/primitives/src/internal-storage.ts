import { createEffect, DEV, untrack } from "solid-js";
import { access, accessUntracked, optionIfLoaded } from "#/src/internal-access.ts";
import { inTheBrowser } from "#/src/internal-browser-api.ts";
import {
  type BrowserCallback,
  createBrowserSignal,
  createBrowserValue,
  mapBrowserValue,
} from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import { type Held, type StorageSignal, storageStep } from "#/src/internal-storage-decisions.ts";
import type {
  BrowserValue,
  StorageOptions,
  StorageReadOptions,
  StorageReturn,
} from "#/src/types.ts";

type StorageArea = "localStorage" | "sessionStorage";

type Told<T> = { readonly key: string; readonly value: T | undefined };

type Entry<T> = {
  readonly key: string;
  held: Held<T>;
  readonly value: BrowserValue<T | undefined>;
  readonly show: (value: T | undefined) => void;
};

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
  const read: BrowserCallback<[key: string], T | undefined> = (key) =>
    storedValue(name, key, options);
  const fallback = () => accessUntracked(options.defaultValue);
  const fallbackIfLoaded = () => optionIfLoaded(() => options.defaultValue);
  const followsNow = () => optionIfLoaded(() => options.sync) ?? true;
  const keep: BrowserCallback<[key: string, held: Held<T>], Entry<T>> = (key, held) => {
    const known = entries.get(key);
    if (known) {
      known.held = held;
      known.show(held.value);
      return known;
    }
    const [value, show] = createBrowserSignal(held.value);
    const entry = { key, held, value, show };
    entries.set(key, entry);
    return entry;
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
    const text =
      stores === "value"
        ? untrack(() => (options.serialize ?? JSON.stringify)(held.value as T))
        : undefined;
    unlessRefused(
      name,
      (area) => (text === undefined ? area.removeItem(key) : area.setItem(key, text)),
      () => undefined,
    );
    keep(key, held);
    const detail: Told<T> = { key, value: held.value };
    window.dispatchEvent(new CustomEvent(toldAs[name], { detail }));
  };
  const hear: BrowserCallback<[key: string, value: T | undefined], void> = (key, value) => {
    keep(key, storageStep({ kind: "hear", value }, fallbackIfLoaded).held);
  };
  const entry = createBrowserValue<Entry<T> | undefined, string>(
    (deliver, onStop, key) => {
      const started = entryOf(key);
      onStop(() => {
        if (entries.get(key) === started) entries.delete(key);
      });
      onStop(
        watchEvents(window, ["storage"], (event) => {
          const concerns = event.key === key || event.key === null;
          if (!concerns || event.storageArea === null || !followsNow()) return;
          const here = unlessRefused(
            name,
            (area) => area === event.storageArea,
            () => false,
          );
          if (here) hear(key, read(key));
        }),
      );
      onStop(
        watchEvents(window, [toldAs[name]], (event) => {
          const told = (event as CustomEvent<Told<T>>).detail;
          if (told.key === key && followsNow()) hear(key, told.value);
        }),
      );
      deliver(started);
    },
    { loadingValue: undefined, config: () => access(options.key) },
  );
  const value = mapBrowserValue(entry, (current) => {
    if (!current) access(options.key);
    const shown = current?.value();
    return shown === undefined ? access(options.defaultValue) : shown;
  });
  createEffect(
    () => {
      value();
      return entry();
    },
    (started) => {
      if (!started) return;
      const { key, held } = started;
      take(key, { kind: "settle", held, read: () => read(key) });
    },
  );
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
