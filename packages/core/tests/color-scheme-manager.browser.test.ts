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
