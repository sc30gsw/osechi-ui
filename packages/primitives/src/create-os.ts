import { lookUp } from "#/src/internal-browser-api.ts";
import { createBrowserValue } from "#/src/internal-browser-value.ts";
import { osOf } from "#/src/internal-os.ts";
import type { BrowserValue, OperatingSystem } from "#/src/types.ts";

/**
 * The operating system the browser runs on, read from `navigator.userAgent`. An iPad that sends the
 * user agent of a Mac counts as `"ios"`, because it takes touch. It is `"undetermined"` as its
 * loading value, and where the user agent names no system it knows.
 *
 * A browser can send any user agent, so use it for a hint, such as which modifier key a shortcut
 * shows, and test for a feature to decide what the page can do.
 *
 * ```tsx
 * const os = createOs();
 * return <kbd>{os() === "macos" ? "⌘" : "Ctrl"} K</kbd>;
 * ```
 */
export function createOs(): BrowserValue<OperatingSystem> {
  return createBrowserValue<OperatingSystem>(
    (deliver) => deliver(osOf(lookUp(navigator, "userAgent") ?? "", "ontouchend" in document)),
    { loadingValue: "undetermined" },
  );
}
