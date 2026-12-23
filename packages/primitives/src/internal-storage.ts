import { createEffect, DEV, untrack } from "solid-js";
import { access, accessUntracked } from "#/src/internal-access.ts";
import { inTheBrowser } from "#/src/internal-browser-api.ts";
import { type BrowserCallback, createSettableBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import { type Held, type StorageSignal, storageStep } from "#/src/internal-storage-decisions.ts";
import type { StorageOptions, StorageReadOptions, StorageReturn } from "#/src/types.ts";

type StorageArea = "localStorage" | "sessionStorage";

type Told<T> = { readonly key: string; readonly value: T | undefined };

type Current<T> = { readonly key: string; readonly held: Held<T> };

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
      console.warn(`[osechi] ${name} is refused, so the value lives only on this page.`, error);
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
  const live: { current?: Current<T>; shows?: string } = {};
  const fallback = () => accessUntracked(options.defaultValue);
  const heldFor: BrowserCallback<[key: string], Held<T>> = (key) => {
    if (live.current?.key === key) return live.current.held;
    const stored = storedValue(name, key, options);
    const { held } = storageStep({ kind: "start", value: stored }, fallback());
    live.current = { key, held };
    return held;
  };
  const take: BrowserCallback<[key: string, signal: StorageSignal<T>], void> = (key, signal) => {
    const { held, stores } = storageStep(signal, fallback());
    if (stores !== "nothing") {
      const text =
        stores === "value"
          ? untrack(() => (options.serialize ?? JSON.stringify)(held.value as T))
          : undefined;
      unlessRefused(
        name,
        (area) => (text === undefined ? area.removeItem(key) : area.setItem(key, text)),
        () => undefined,
      );
    }
    live.current = { key, held };
    if (live.shows === key) show(held.value);
    if (stores === "nothing") return;
    const detail: Told<T> = { key, value: held.value };
    window.dispatchEvent(new CustomEvent(toldAs[name], { detail }));
  };
  const [value, show] = createSettableBrowserValue<T | undefined, string>(
    (deliver, keep, key) => {
      deliver(heldFor(key).value);
      live.shows = key;
      const follows = () => access(options.sync ?? true);
      keep(
        watchEvents(window, ["storage"], (event) => {
          const concerns = event.key === key || event.key === null;
          if (!concerns || event.storageArea === null || !follows()) return;
          const here = unlessRefused(
            name,
            (area) => area === event.storageArea,
            () => false,
          );
          if (here) take(key, { kind: "hear", value: storedValue(name, key, options) });
        }),
      );
      keep(
        watchEvents(window, [toldAs[name]], (event) => {
          const told = (event as CustomEvent<Told<T>>).detail;
          if (told.key === key && follows()) take(key, { kind: "hear", value: told.value });
        }),
      );
    },
    { loadingValue: fallback(), config: () => access(options.key) },
  );
  createEffect(
    () => ({ key: access(options.key), value: value() }),
    ({ key }) => {
      if (live.current?.key === key) take(key, { kind: "settle", held: live.current.held });
    },
  );
  const setValue = createBrowserCommand(
    (next: T | undefined | ((previous: T | undefined) => T | undefined)) => {
      const key = accessUntracked(options.key);
      const updated = () =>
        (next as (previous: T | undefined) => T | undefined)(heldFor(key).value);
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
