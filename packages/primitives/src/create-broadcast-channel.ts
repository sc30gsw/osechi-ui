import { createSignal } from "solid-js";
import { access } from "#/src/internal-access.ts";
import {
  branded,
  createBrowserSignal,
  createBrowserValue,
  createSettledBrowserValue,
  whereAllowed,
} from "#/src/internal-browser-value.ts";
import { lookUp } from "#/src/internal-browser-api.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import type { BrowserValue, MaybeAccessor } from "#/src/types.ts";

export type BroadcastChannelReturn<T> = {
  readonly supported: BrowserValue<boolean>;
  /** `null` where the browser lacks or refuses it, and after `close`. */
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
  /**
   * Closes the open channel. A new one opens only when `name` changes, even if `close` is called
   * before that change is flushed.
   */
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
  const live: { open: { instance: BroadcastChannel; close: () => void } | undefined } = {
    open: undefined,
  };
  const channel = createSettledBrowserValue<BroadcastChannel | null, string>(
    null,
    (deliver, current) => {
      const Channel = lookUp(window, "BroadcastChannel");
      const nothing = () => undefined;
      const instance = Channel && whereAllowed(() => new Channel(current), nothing, nothing);
      if (!instance) {
        deliver(null);
        return nothing;
      }
      const closeInstance = () => {
        live.open = undefined;
        instance.close();
      };
      live.open = {
        instance,
        close: () => {
          closeInstance();
          deliver(null);
        },
      };
      deliver(instance);
      return disposeAll([
        watchEvents(instance, ["message"], (event) => {
          setArrived({ message: (event as MessageEvent<T>).data });
        }),
        watchEvents(instance, ["messageerror"], (event) => setError(event as MessageEvent)),
        closeInstance,
      ]);
    },
    () => access(name),
  );
  const post = createBrowserCommand(
    (message: T) => live.open?.instance.postMessage(message),
    () => undefined,
  );
  const close = createBrowserCommand(
    () => live.open?.close(),
    () => undefined,
  );
  return { supported, channel, data: branded(() => arrived()?.message), error, post, close };
}
