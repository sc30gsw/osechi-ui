import { createMediaQuery } from "#/src/create-media-query.ts";
import { accessUntracked } from "#/src/internal-access.ts";
import { mapBrowserValue } from "#/src/internal-browser-value.ts";
import type { BrowserValue, ReadOnce } from "#/src/types.ts";

/**
 * The colour scheme the user's system asks for, `"dark"` where `(prefers-color-scheme: dark)`
 * matches and `"light"` elsewhere, followed through the media query list's `change` event. It is
 * the system's preference, not the scheme a page or a provider shows.
 *
 * Its loading value is `initialValue`, read once, or `"light"`, and it stays so where the browser
 * has no `matchMedia`.
 *
 * ```ts
 * const preferred = createPreferredColorScheme();
 * ```
 */
export function createPreferredColorScheme(
  initialValue?: ReadOnce<"light" | "dark" | undefined>,
): BrowserValue<"light" | "dark"> {
  return mapBrowserValue(
    createMediaQuery("(prefers-color-scheme: dark)", accessUntracked(initialValue) === "dark"),
    (dark) => (dark ? "dark" : "light"),
  );
}
