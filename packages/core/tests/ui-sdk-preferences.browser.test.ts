import { expect, test } from "vite-plus/test";
import type * as Headless from "#/src/headless.ts";

const headless = (await import("#/dist/headless.js")) as typeof Headless;

test("stored values do not change initialState, while browser get reads them", () => {
  const storage = headless.createLocalColorSchemeStorage("u5-preferences-initial");
  storage.remove();
  storage.set("dark");
  const scheme = headless.createColorSchemePreference({ storage });
  try {
    expect(scheme.initialState).toEqual({
      value: "system",
      system: "unknown",
      resolved: "unknown",
    });
    expect(scheme.get().value).toBe("dark");
    expect(scheme.get().system).toBe("light");
    expect(scheme.get().resolved).toBe("dark");
  } finally {
    storage.remove();
  }
});

test("set writes storage and external removal restores the default for subscribers", () => {
  const storage = headless.createLocalColorSchemeStorage("u5-preferences-clear");
  storage.remove();
  const scheme = headless.createColorSchemePreference({ storage });
  const states: string[] = [];
  const unsubscribe = scheme.subscribe((state) => states.push(state.value));
  try {
    expect(scheme.set("dark")).toBe(true);
    expect(storage.get()).toBe("dark");
    expect(scheme.get().value).toBe("dark");
    expect(storage.remove()).toBe(true);
    expect(scheme.get().value).toBe("system");
    expect(states).toEqual(["dark", "system"]);
  } finally {
    unsubscribe();
    storage.remove();
  }
});

test("broken storage does not stop in-memory choice, but removal alone cannot clear it", () => {
  const original = {
    getItem: Reflect.get(Storage.prototype, "getItem") as Storage["getItem"],
    setItem: Reflect.get(Storage.prototype, "setItem") as Storage["setItem"],
    removeItem: Reflect.get(Storage.prototype, "removeItem") as Storage["removeItem"],
  };
  for (const method of ["getItem", "setItem", "removeItem"] as const) {
    Storage.prototype[method] = () => {
      throw new DOMException("The storage is blocked.", "SecurityError");
    };
  }
  const storage = headless.createLocalColorSchemeStorage("u5-preferences-broken");
  const scheme = headless.createColorSchemePreference({ storage });
  const unsubscribe = scheme.subscribe(() => undefined);
  try {
    expect(scheme.set("dark")).toBe(true);
    expect(scheme.get().value).toBe("dark");
    expect(storage.remove()).toBe(false);
    expect(scheme.get().value).toBe("dark");
    expect(scheme.set("system")).toBe(true);
    expect(scheme.get().value).toBe("system");
  } finally {
    unsubscribe();
    Storage.prototype.getItem = original.getItem;
    Storage.prototype.setItem = original.setItem;
    Storage.prototype.removeItem = original.removeItem;
  }
});

test("cancellation can hold a forced isolated scheme", () => {
  const scheme = headless.createColorSchemePreference({
    defaultValue: "dark",
    onValueChange: (_value, details) => details.cancel(),
  });
  expect(scheme.set("light")).toBe(false);
  expect(scheme.get()).toMatchObject({ value: "dark", resolved: "dark" });
});

test("a storage event for the key follows another page's value and clearing the key restores the default", () => {
  const key = "u5-preferences-storage-event";
  const storage = headless.createLocalColorSchemeStorage(key);
  storage.remove();
  const scheme = headless.createColorSchemePreference({ storage });
  const unsubscribe = scheme.subscribe(() => undefined);
  try {
    localStorage.setItem(key, "dark");
    window.dispatchEvent(
      new StorageEvent("storage", { key, newValue: "dark", storageArea: localStorage }),
    );
    expect(scheme.get().value).toBe("dark");

    localStorage.removeItem(key);
    window.dispatchEvent(new StorageEvent("storage", { key: null, storageArea: localStorage }));
    expect(scheme.get().value).toBe("system");
  } finally {
    unsubscribe();
    storage.remove();
  }
});

test("system preference changes resolve system to dark and light while subscribed", () => {
  let dark = false;
  let change: (() => void) | undefined;
  const query = {
    media: "(prefers-color-scheme: dark)",
    get matches() {
      return dark;
    },
    addEventListener: (_type: string, listener: EventListener) => {
      change = listener as () => void;
    },
    removeEventListener: () => undefined,
  };
  const view = { matchMedia: () => query as unknown as MediaQueryList } as unknown as Window;
  const scheme = headless.createColorSchemePreference({ view, initial: "light" });
  const states: string[] = [];
  const unsubscribe = scheme.subscribe((state) => states.push(state.resolved));
  try {
    expect(scheme.get()).toMatchObject({ value: "system", system: "light", resolved: "light" });
    dark = true;
    change?.();
    expect(scheme.get()).toMatchObject({ system: "dark", resolved: "dark" });
    dark = false;
    change?.();
    expect(scheme.get()).toMatchObject({ system: "light", resolved: "light" });
    expect(states).toEqual(["dark", "light"]);
  } finally {
    unsubscribe();
  }
});

test("a non-global first-paint script writes its parent element without a storage cache", () => {
  const scheme = headless.createColorSchemePreference({ defaultValue: "dark", global: false });
  const host = document.createElement("div");
  const script = document.createElement("script");
  script.textContent = headless.colorSchemePreferencesScript([scheme]);
  try {
    host.append(script);
    document.body.append(host);
    expect(host.getAttribute("data-color-scheme")).toBe("dark");
    expect(document.documentElement.getAttribute("data-color-scheme")).toBeNull();
    expect(Reflect.has(window, "__uiSdkStorage")).toBe(false);
  } finally {
    host.remove();
    Reflect.deleteProperty(window, "__uiSdkStorage");
  }
});

test("the first-paint script writes the unresolved system choice", () => {
  const storage = headless.createLocalColorSchemeStorage("u5-preferences-system-script");
  storage.remove();
  const scheme = headless.createColorSchemePreference({ storage, global: true });
  const script = document.createElement("script");
  script.textContent = headless.colorSchemePreferencesScript([scheme]);
  try {
    document.body.append(script);
    expect(document.documentElement.getAttribute("data-color-scheme")).toBe("system");
  } finally {
    script.remove();
    document.documentElement.removeAttribute("data-color-scheme");
    Reflect.deleteProperty(window, "__uiSdkStorage");
    storage.remove();
  }
});

test("the first-paint script writes the scheme and leaves a global storage cache", () => {
  const storage = headless.createLocalColorSchemeStorage("u5-preferences-script");
  storage.remove();
  storage.set("dark");
  const scheme = headless.createColorSchemePreference({ storage, global: true });
  const script = document.createElement("script");
  script.textContent = headless.colorSchemePreferencesScript([scheme]);
  try {
    document.body.append(script);
    expect(document.documentElement.getAttribute("data-color-scheme")).toBe("dark");
    expect(Reflect.has(window, "__uiSdkStorage")).toBe(true);
  } finally {
    script.remove();
    document.documentElement.removeAttribute("data-color-scheme");
    Reflect.deleteProperty(window, "__uiSdkStorage");
    storage.remove();
  }
});
