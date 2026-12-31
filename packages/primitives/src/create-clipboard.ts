import { type Accessor, onCleanup } from "solid-js";
import { optionIfLoaded } from "#/src/internal-access.ts";
import { browserMethod, lookUp } from "#/src/internal-browser-api.ts";
import { type BrowserCallback, createBrowserValue } from "#/src/internal-browser-value.ts";
import {
  copyAfter,
  type CopyEvent,
  type CopyOutcome,
  type CopyState,
} from "#/src/internal-clipboard-decisions.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { sameValue } from "#/src/internal-equal.ts";
import { createValue } from "#/src/internal-value.ts";
import type { BrowserValue, MaybeAccessor } from "#/src/types.ts";

/** What `copy` of `createClipboard` takes: text, or an image or other data the browser can hold. */
export type ClipboardCopyValue =
  | string
  | number
  | boolean
  | Blob
  | ClipboardItem
  | readonly ClipboardItem[];

export type ClipboardOptions = {
  /**
   * How long `copied` stays `true`, in milliseconds. Default `2000`, also while it is still loading;
   * read when a copy lands.
   */
  timeout?: MaybeAccessor<number | undefined>;
};

export type ClipboardReturn = {
  /**
   * Writes `value` to the clipboard. A string, a number and a boolean are written as text, a `Blob`
   * as one item of its type, and a `ClipboardItem` or a list of `ClipboardItem`s as it is.
   */
  copy: (value: ClipboardCopyValue) => void;
  /** Clears `copied` and `error`, and ignores a copy that has not landed yet. */
  reset: () => void;
  /** Whether the last copy that settled landed, less than `timeout` milliseconds ago. */
  copied: Accessor<boolean>;
  /** Why the last copy that settled failed, or `null`. */
  error: Accessor<Error | null>;
  /** Whether the browser can copy a `Blob` or a `ClipboardItem`. */
  supported: BrowserValue<boolean>;
};

const defaultTimeout = 2000;

type ClipboardData = Exclude<ClipboardCopyValue, string | number | boolean>;

function itemsOf(value: ClipboardData): ClipboardItem[] {
  if ("types" in value) return [value];
  return "type" in value ? [new ClipboardItem({ [value.type]: value })] : Array.from(value);
}

function writeDataOf(view: Window): ((value: ClipboardData) => Promise<void>) | undefined {
  const write = browserMethod(lookUp(view.navigator, "clipboard"), "write");
  return write && "ClipboardItem" in view ? async (value) => write(itemsOf(value)) : undefined;
}

function writeOf(view: Window, value: ClipboardCopyValue): (() => Promise<void>) | undefined {
  if (typeof value === "object") {
    const writeData = writeDataOf(view);
    return writeData && (() => writeData(value));
  }
  const writeText = browserMethod(lookUp(view.navigator, "clipboard"), "writeText");
  return writeText && (() => writeText(String(value)));
}

/**
 * Copies text, an image or other data to the clipboard, and tells whether that worked. Text goes
 * through `navigator.clipboard.writeText`, and a `Blob` or a `ClipboardItem` through
 * `navigator.clipboard.write`. `supported` says whether the browser can do the second. It is `false`
 * on the server and until the page has hydrated. Every browser that can takes `image/png`, and each
 * decides which other types it takes. Turn any other object into text first. For an image that is
 * still loading, give a `ClipboardItem` its promise, since a browser may refuse a copy that starts
 * after the user's click has passed.
 *
 * When a copy lands, `copied` is `true` for `timeout` milliseconds, and a copy that lands in that
 * time starts it again. When the browser refuses a copy, `copied` is `false` and `error` holds the
 * browser's error until a copy lands or `reset` is called. Where the page has no
 * `navigator.clipboard`, as on a page not served over HTTPS, `error` says so, and so it does for a
 * `Blob` where `supported` is `false`. Only the latest copy counts: one that lands or fails after a
 * newer one was asked for, or after `reset`, changes nothing.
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
 *
 * ```tsx
 * const { copy, supported } = createClipboard();
 * const copyImage = () => {
 *   const image = fetch(props.pngSrc).then((response) => response.blob());
 *   copy(new ClipboardItem({ "image/png": image }));
 * };
 * return <button disabled={!supported()} onClick={copyImage}>Copy image</button>;
 * ```
 */
export function createClipboard(options: ClipboardOptions = {}): ClipboardReturn {
  const supported = createBrowserValue<boolean>(
    (deliver) => deliver(writeDataOf(window) !== undefined),
    { loadingValue: false },
  );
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
    (value: ClipboardCopyValue) => {
      const latest = take({ kind: "ask" });
      const refuse = (error: Error) => take({ kind: "refused", copy: latest, error });
      const write = writeOf(window, value);
      if (write) {
        write().then(() => take({ kind: "written", copy: latest }), refuse);
      } else {
        const api = `navigator.clipboard${typeof value === "object" ? ".write of a ClipboardItem" : ""}`;
        refuse(new Error(`createClipboard: ${api} is not supported`));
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
    supported,
  };
}
