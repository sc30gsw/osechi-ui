import { lookUp } from "#/src/internal-browser-api.ts";
import { createBrowserValue, readOn } from "#/src/internal-browser-value.ts";
import type { BrowserValue } from "#/src/types.ts";

/**
 * The languages the user prefers, `navigator.languages`, the most preferred first, read again on
 * every `languagechange` of the window. It is an empty list as its loading value, and where the
 * browser leaves the list out.
 *
 * ```ts
 * const languages = createPreferredLanguages();
 * const locale = () => languages().find((tag) => translated.has(tag)) ?? "en";
 * ```
 */
export function createPreferredLanguages(): BrowserValue<readonly string[]> {
  return createBrowserValue<readonly string[]>(
    readOn(
      () => window,
      ["languagechange"],
      () => lookUp(navigator, "languages") ?? [],
    ),
    { loadingValue: [] },
  );
}
