import { lookUp } from "#/src/internal-browser-api.ts";
import { createBrowserValue, readOn } from "#/src/internal-browser-value.ts";
import type { BrowserValue } from "#/src/types.ts";

/**
 * The language the user prefers most, `navigator.language`, as a tag such as `en-US`, read again on
 * every `languagechange` of the window. Its loading value is `undefined`. `createPreferredLanguages`
 * gives the whole list.
 *
 * ```ts
 * const language = createBrowserLanguage();
 * const price = () => new Intl.NumberFormat(language() ?? "en").format(props.price);
 * ```
 */
export function createBrowserLanguage(): BrowserValue<string | undefined> {
  return createBrowserValue<string | undefined>(
    readOn(
      () => window,
      ["languagechange"],
      () => lookUp(navigator, "language"),
    ),
    { loadingValue: undefined },
  );
}
