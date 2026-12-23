import { createSettableBrowserValue } from "#/src/internal-browser-value.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import type { BrowserValue } from "#/src/types.ts";

export type HashReturn = [hash: BrowserValue<string>, setHash: (hash: string) => void];

/**
 * The hash of the page's address with its `#`, such as `#install`, or `""` where it has none,
 * followed through the window's `hashchange` event. Its loading value is `""`, since a server
 * never receives the hash.
 *
 * `setHash` takes the hash with or without its `#`, and the value is then the hash as the browser
 * writes it, so `setHash("hello world")` gives `#hello%20world`. As a link to a hash does, it adds
 * an entry to the history and scrolls to the element the hash names. It does nothing during the
 * server render, nor once the owner is disposed. While the page hydrates it acts from the first
 * run of an effect created after this hook. `history.pushState` and `history.replaceState` tell a
 * page nothing, so a hash they write is not followed.
 *
 * ```tsx
 * const [hash, setHash] = createHash();
 * return <button onClick={() => setHash("install")}>{hash() || "No section"}</button>;
 * ```
 */
export function createHash(): HashReturn {
  const [hash, show] = createSettableBrowserValue<string, undefined>(
    (deliver, keep) => {
      const read = () => deliver(window.location.hash);
      read();
      keep(watchEvents(window, ["hashchange"], read));
    },
    { loadingValue: "", config: () => undefined },
  );
  const setHash = createBrowserCommand(
    (next: string) => {
      window.location.hash = next.startsWith("#") ? next : `#${next}`;
      show(window.location.hash);
    },
    () => undefined,
  );
  return [hash, setHash];
}
