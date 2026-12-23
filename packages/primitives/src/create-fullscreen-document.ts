import { createBrowserValue, readOn } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import {
  fullscreenElementOf,
  fullscreenEvents,
  toggleFullscreen,
} from "#/src/internal-fullscreen.ts";
import type { BrowserValue } from "#/src/types.ts";

export type FullscreenDocumentReturn = {
  /** Shows the page fullscreen, or leaves fullscreen when anything is in it. */
  toggle: () => Promise<void>;
  /** Whether the whole page is fullscreen. */
  fullscreen: BrowserValue<boolean>;
};

/**
 * Shows the whole page fullscreen, and tells whether it is.
 *
 * `fullscreen` is read again each time anything enters or leaves fullscreen, by `toggle`, by the
 * Escape key or by other code. It is `false` while a part of the page, and not the page, is
 * fullscreen, and on the server. Fullscreen that the browser's own key or menu starts is not
 * reported by browsers.
 *
 * `toggle` rejects with the browser's error when it refuses, as it does outside an event handler.
 * It does nothing where the browser has no fullscreen, during the server render, and once the owner
 * is disposed.
 *
 * ```tsx
 * const { toggle, fullscreen } = createFullscreenDocument();
 * return <button onClick={toggle}>{fullscreen() ? "Leave fullscreen" : "Fullscreen"}</button>;
 * ```
 */
export function createFullscreenDocument(): FullscreenDocumentReturn {
  const fullscreen = createBrowserValue(
    readOn(
      () => document,
      fullscreenEvents,
      (page) => fullscreenElementOf(page) === page.documentElement,
    ),
    { loadingValue: false },
  );
  const toggle = createBrowserCommand(
    () => toggleFullscreen(document, document.documentElement),
    () => Promise.resolve(),
  );
  return { toggle, fullscreen };
}
