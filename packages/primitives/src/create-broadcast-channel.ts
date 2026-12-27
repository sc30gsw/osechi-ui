import { createSignal, untrack } from "solid-js";
import { access } from "#/src/internal-access.ts";
import {
  branded,
  createBrowserSignal,
  createBrowserValue,
  mapBrowserValue,
} from "#/src/internal-browser-value.ts";
import { lookUp } from "#/src/internal-browser-api.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import type { BrowserValue, MaybeAccessor } from "#/src/types.ts";

export type BroadcastChannelReturn<T> = {
  /** Whether the browser has `BroadcastChannel`. */
  readonly supported: BrowserValue<boolean>;
  /** The open channel, or `null` on the server, without one and after `close`. */
  readonly channel: BrowserValue<BroadcastChannel | null>;
  /**
   * The last message that arrived, `undefined` before the first. An effect that reads it runs for
   * each message, one equal to the last among them.
   */
  readonly data: BrowserValue<T | undefined>;
  /** The last `messageerror` event, for a message the browser could not read, or `null`. */
  readonly error: BrowserValue<MessageEvent | null>;
  /** Sends a message to every other context on the channel. Does nothing while none is open. */
  readonly post: (message: T) => void;
  /** Closes the channel. It opens again only when `name` changes. */
  readonly close: () => void;
};

type Opened = {
  readonly channel: BrowserValue<BroadcastChannel | null>;
  readonly close: () => void;
};

/**
 * Sends messages between the tabs, frames and workers of one origin, with the browser's
 * `BroadcastChannel`. Every context that opens a channel of the same `name` gets what the others
 * `post`, but not what it posts itself. A message is copied as `structuredClone` copies it, and
 * `post` throws the browser's error for one it cannot copy, such as a function.
 *
 * A change of `name` closes the channel and opens one of the new name, and `data` and `error` keep
 * the last message until another arrives. The channel closes when the owner is disposed. `T` is a
 * promise of the app: nothing checks a message that arrives.
 *
 * On the server and while the page hydrates, `supported` is `false`, `channel` and `error` are
 * `null` and `data` is `undefined`.
 *
 * ```tsx
 * const { data, post } = createBroadcastChannel<"signed out">("session");
 * createEffect(data, (message) => {
 *   if (message === "signed out") props.onSignOut();
 * });
 * return <button onClick={() => post("signed out")}>Sign out in every tab</button>;
 * ```
 */
export function createBroadcastChannel<T = unknown>(
  name: MaybeAccessor<string>,
): BroadcastChannelReturn<T> {
  const supported = createBrowserValue<boolean>(
    (deliver) => deliver(lookUp(window, "BroadcastChannel") !== undefined),
    { loadingValue: false },
  );
  const [arrived, setArrived] = createSignal<{ message: T } | undefined>(undefined);
  const [error, setError] = createBrowserSignal<MessageEvent | null>(null);
  const opened = createBrowserValue<Opened | undefined, string>(
    (deliver, onStop, current) => {
      const Channel = lookUp(window, "BroadcastChannel");
      if (!Channel) return;
      const instance = new Channel(current);
      const [channel, show] = createBrowserSignal<BroadcastChannel | null>(instance);
      onStop(() => instance.close());
      onStop(
        watchEvents(instance, ["message"], (event) => {
          setArrived({ message: (event as MessageEvent<T>).data });
        }),
      );
      onStop(watchEvents(instance, ["messageerror"], (event) => setError(event as MessageEvent)));
      deliver({
        channel,
        close: () => {
          instance.close();
          show(null);
        },
      });
    },
    { loadingValue: undefined, config: () => access(name) },
  );
  const post = createBrowserCommand(
    (message: T) => untrack(() => opened()?.channel())?.postMessage(message),
    () => undefined,
  );
  const close = createBrowserCommand(
    () => untrack(opened)?.close(),
    () => undefined,
  );
  return {
    supported,
    channel: mapBrowserValue(opened, (current) => current?.channel() ?? null),
    data: branded(() => arrived()?.message),
    error,
    post,
    close,
  };
}
