import { isServer } from "@solidjs/web";
import type { OsechiColorSchemeManager } from "#/src/color-scheme-manager.ts";
import { warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";
import { isColorScheme, type OsechiColorScheme } from "#/src/color-schemes.ts";

type LocalStorageColorSchemeManagerOptions = { key?: string };

type Stored = OsechiColorScheme | undefined;

type Listener = { key: string; deliver: (stored: Stored) => void };

export const colorSchemeStorageKey = "osechi-color-scheme-value";

const listeners = new Set<Listener>();

function withStorage<T>(use: (storage: Storage) => T, fallback: T): T {
  try {
    return isServer ? fallback : use(globalThis.localStorage);
  } catch {
    return fallback;
  }
}

function schemeIn(value: string | null): Stored {
  return isColorScheme(value) ? value : undefined;
}

function tell(key: string, stored: Stored, except?: Listener) {
  for (const listener of listeners) {
    if (listener !== except && listener.key === key) listener.deliver(stored);
  }
}

function followOtherPages(event: StorageEvent) {
  if (!withStorage((storage) => event.storageArea === storage, false)) return;
  if (event.key === null) {
    for (const listener of listeners) listener.deliver(undefined);
  } else {
    tell(event.key, schemeIn(event.newValue));
  }
}

/** @public */
export function localStorageColorSchemeManager({
  key = colorSchemeStorageKey,
}: LocalStorageColorSchemeManagerOptions = {}): OsechiColorSchemeManager {
  let defaultValue: OsechiColorScheme = "light";
  let own: Listener | undefined;
  const unsubscribe = () => {
    if (own === undefined) return;
    listeners.delete(own);
    own = undefined;
    if (!isServer && listeners.size === 0) {
      globalThis.removeEventListener("storage", followOtherPages);
    }
  };
  return {
    get: (given) => {
      defaultValue = given;
      return withStorage((storage) => schemeIn(storage.getItem(key)), undefined) ?? given;
    },
    set: (value) => {
      const saved = withStorage((storage) => {
        storage.setItem(key, value);
        return true;
      }, isServer);
      if (!saved) {
        warnInTheBrowserDuringDevelopment(
          () =>
            `The colour-scheme manager for the key "${key}" could not store "${value}", because local storage refused it. The scheme changes on this page and is lost at the next load.`,
        );
      }
      tell(key, value, own);
    },
    clear: () => {
      withStorage((storage) => storage.removeItem(key), undefined);
      tell(key, undefined, own);
    },
    subscribe: (onUpdate) => {
      if (own !== undefined) {
        warnInTheBrowserDuringDevelopment(
          () =>
            `A colour-scheme manager for the key "${key}" was given to a second provider, which takes the first one's place. Give each provider its own manager.`,
        );
      }
      unsubscribe();
      own = { key, deliver: (stored) => onUpdate(stored ?? defaultValue) };
      if (!isServer && listeners.size === 0) {
        globalThis.addEventListener("storage", followOtherPages);
      }
      listeners.add(own);
    },
    unsubscribe,
  };
}
