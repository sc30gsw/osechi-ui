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
