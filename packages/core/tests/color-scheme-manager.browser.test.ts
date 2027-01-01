import { afterEach, expect, test, vi } from "vite-plus/test";
import { localStorageColorSchemeManager } from "#/src/local-storage-manager.ts";

afterEach(() => vi.restoreAllMocks());

test(
  "a local-storage manager given to a second provider warns in development, and one that is re-subscribed after it left or given to one provider does not",
  { tags: ["rule:colour-scheme-manager-gives"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const manager = localStorageColorSchemeManager({ key: "shared-by-two" });

    manager.subscribe(() => undefined);
    manager.unsubscribe();
    manager.subscribe(() => undefined);
    expect(warn).not.toHaveBeenCalled();

    manager.subscribe(() => undefined);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain("shared-by-two");
    manager.unsubscribe();
  },
);

test(
  "a local-storage manager whose set the storage refuses warns in development and still tells the other managers of its key, and one whose set is stored does not warn",
  { tags: ["rule:colour-scheme-manager-gives"] },
  () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const key = "refused-by-storage";
    const manager = localStorageColorSchemeManager({ key });
    const sibling = localStorageColorSchemeManager({ key });
    const told = vi.fn();
    sibling.subscribe(told);

    manager.set("dark");
    expect(warn).not.toHaveBeenCalled();
    manager.clear();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    manager.set("auto");
    sibling.unsubscribe();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain(key);
    expect(told).toHaveBeenLastCalledWith("auto");
  },
);

function storageEvent(init: StorageEventInit) {
  globalThis.dispatchEvent(new StorageEvent("storage", { storageArea: localStorage, ...init }));
}

test("a local-storage manager hears what another page writes or clears in local storage for its key, and a clear of the whole storage", () => {
  const manager = localStorageColorSchemeManager({ key: "followed" });
  const told = vi.fn();
  manager.subscribe(told);

  storageEvent({ key: "followed", newValue: null });
  expect(told.mock.lastCall, "before a default is read").toEqual(["light"]);
  manager.get("auto");
  storageEvent({ key: "followed", newValue: "dark" });
  expect(told.mock.lastCall, "written").toEqual(["dark"]);
  storageEvent({ key: "followed", newValue: "bogus" });
  expect(told.mock.lastCall, "no scheme").toEqual(["auto"]);
  storageEvent({ key: "followed", newValue: "dark" });
  storageEvent({ key: null });
  expect(told.mock.lastCall, "all cleared").toEqual(["auto"]);

  const before = told.mock.calls.length;
  storageEvent({ key: "another", newValue: "dark" });
  storageEvent({ key: "followed", newValue: "dark", storageArea: sessionStorage });
  vi.spyOn(globalThis, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError");
  });
  globalThis.dispatchEvent(new StorageEvent("storage", { key: "followed", newValue: "dark" }));
  expect(told, "another key, another storage and a refused one").toHaveBeenCalledTimes(before);
  manager.unsubscribe();
});

test("a manager tells the others of its key what it sets and clears and not itself, and tells nobody after it left", () => {
  const key = "told-to-the-others";
  const [first, second] = [0, 1].map(() => {
    const manager = localStorageColorSchemeManager({ key });
    const told = vi.fn();
    manager.subscribe(told);
    return { manager, told };
  });
  first.manager.get("auto");
  second.manager.get("light");

  first.manager.set("dark");
  second.manager.clear();
  expect(first.told.mock.calls).toEqual([["auto"]]);
  expect(second.told.mock.calls).toEqual([["dark"]]);

  first.manager.unsubscribe();
  second.manager.set("dark");
  storageEvent({ key, newValue: "dark" });
  expect(first.told).toHaveBeenCalledTimes(1);
  expect(second.told).toHaveBeenCalledTimes(2);
  second.manager.unsubscribe();
  second.manager.clear();
});

test("a provider that takes another's manager hears in its place", () => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const manager = localStorageColorSchemeManager({ key: "taken-over" });
  const [replaced, told] = [vi.fn(), vi.fn()];
  manager.subscribe(replaced);
  manager.subscribe(told);

  storageEvent({ key: "taken-over", newValue: "dark" });
  expect(replaced).not.toHaveBeenCalled();
  expect(told.mock.calls).toEqual([["dark"]]);
  manager.unsubscribe();
});

test("the page is listened to until the last manager leaves it", () => {
  const added = vi.spyOn(globalThis, "addEventListener");
  const removed = vi.spyOn(globalThis, "removeEventListener");
  const [first, second] = ["first", "second"].map((key) => localStorageColorSchemeManager({ key }));
  first.subscribe(() => undefined);
  second.subscribe(() => undefined);
  const [, listener] = added.mock.calls[0] ?? [];
  first.unsubscribe();
  expect(removed).not.toHaveBeenCalled();
  second.unsubscribe();
  expect(removed.mock.calls).toEqual([["storage", listener]]);
});
