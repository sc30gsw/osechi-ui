import { type Accessor, onCleanup } from "solid-js";
import { optionIfLoaded } from "#/src/internal-access.ts";
import { browserMethod, lookUp } from "#/src/internal-browser-api.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import {
  copyAfter,
  type CopyEvent,
  type CopyOutcome,
  type CopyState,
} from "#/src/internal-clipboard-decisions.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { sameValue } from "#/src/internal-equal.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor } from "#/src/types.ts";

export type ClipboardOptions = {
  /**
   * How long `copied` stays `true`, in milliseconds. Default `2000`, also while it is still loading;
   * read when a copy lands.
   */
  timeout?: MaybeAccessor<number | undefined>;
};

export type ClipboardReturn = {
  /** Writes `value` to the clipboard as text, `String(value)`. */
  copy: (value: unknown) => void;
  /** Clears `copied` and `error`, and ignores a copy that has not landed yet. */
  reset: () => void;
  /** Whether the last copy that settled landed, less than `timeout` milliseconds ago. */
  copied: Accessor<boolean>;
  /** Why the last copy that settled failed, or `null`. */
  error: Accessor<Error | null>;
};

const defaultTimeout = 2000;

/**
 * Copies text to the clipboard with `navigator.clipboard.writeText`, and tells whether that worked.
 *
 * When a copy lands, `copied` is `true` for `timeout` milliseconds, and a copy that lands in that
 * time starts it again. When the browser refuses a copy, `copied` is `false` and `error` holds the
 * browser's error until a copy lands or `reset` is called. Where the page has no
 * `navigator.clipboard`, as on a page not served over HTTPS, `error` says so. Only the latest copy
 * counts: one that lands or fails after a newer one was asked for, or after `reset`, changes
 * nothing.
 *
 * `copy` and `reset` do nothing during the server render, and nothing once the owner is disposed.
 * While the page hydrates they do nothing in a component's body, nor in the first run of an effect
 * created before `createClipboard` was called. Call `copy` from an event handler, since a browser
 * may refuse it anywhere else.
 *
 * ```tsx
 * const { copy, copied } = createClipboard({ timeout: 1000 });
 * return <button onClick={() => copy(props.link)}>{copied() ? "Copied" : "Copy link"}</button>;
 * ```
 */
export function createClipboard(options: ClipboardOptions = {}): ClipboardReturn {
  const outcome = createValue<CopyOutcome>({ kind: "none" }, sameValue);
  const held: { state: CopyState; expiry: ReturnType<typeof setTimeout> | undefined } = {
    state: { latest: 0, outcome: { kind: "none" } },
    expiry: undefined,
  };
  const take: BrowserCallback<[event: CopyEvent], number> = (event) => {
    const before = held.state;
    const next = copyAfter(before, event);
    held.state = next;
    if (next.outcome !== before.outcome) {
      clearTimeout(held.expiry);
      outcome.update(() => next.outcome);
      held.expiry =
        next.outcome.kind === "copied"
          ? setTimeout(
              () => take({ kind: "expire" }),
              optionIfLoaded(() => options.timeout) ?? defaultTimeout,
            )
          : undefined;
    }
    return next.latest;
  };
  const copy = createBrowserCommand(
    (value: unknown) => {
      const latest = take({ kind: "ask" });
      const refuse = (error: Error) => take({ kind: "refused", copy: latest, error });
      const write = browserMethod(lookUp(navigator, "clipboard"), "writeText");
      if (write) {
        write(String(value)).then(() => take({ kind: "written", copy: latest }), refuse);
      } else {
        refuse(new Error("createClipboard: navigator.clipboard is not supported"));
      }
    },
    () => undefined,
  );
  const reset = createBrowserCommand(
    () => {
      take({ kind: "reset" });
    },
    () => undefined,
  );
  const forget: BrowserCallback<[], void> = () => clearTimeout(held.expiry);
  onCleanup(() => {
    held.state = copyAfter(held.state, { kind: "reset" });
    if (held.expiry !== undefined) forget();
  });
  return {
    copy,
    reset,
    copied: () => outcome.get().kind === "copied",
    error: () => {
      const current = outcome.get();
      return current.kind === "failed" ? current.error : null;
    },
  };
}
