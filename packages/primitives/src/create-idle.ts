import type { Accessor } from "solid-js";
import { access, accessUntracked } from "#/src/internal-access.ts";
import { createAttachment } from "#/src/internal-attachment.ts";
import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { oneShotTimer } from "#/src/internal-timer.ts";
import { createValue } from "#/src/internal-value.ts";
import type { MaybeAccessor, ReadOnce } from "#/src/types.ts";

export type IdleOptions = {
  /**
   * The events of the document that count as activity. Default `keydown`, `mousemove`, `touchmove`,
   * `click`, `scroll` and `wheel`. The list is live and compared by value.
   */
  events?: MaybeAccessor<readonly (keyof DocumentEventMap)[] | undefined>;
  /** Whether the user counts as idle before the first activity or the first timeout. Default `true`. */
  initialState?: ReadOnce<boolean>;
};

const activityEvents = Object.freeze([
  "keydown",
  "mousemove",
  "touchmove",
  "click",
  "scroll",
  "wheel",
] as const satisfies (keyof DocumentEventMap)[]);

/**
 * Whether the user has done nothing on the page for `timeout` milliseconds. An activity event makes
 * it `false` at once and starts the wait again. The first wait starts once the owner's effects run,
 * without an event. Until then, and on the server, it is `initialState`.
 *
 * `timeout` is live. A change of it or of `events` starts a full new wait and leaves the value as it
 * is. Events are read in the capture phase of the document, so a widget that stops one hides no
 * activity. A `scroll` counts when the page itself scrolls.
 *
 * ```tsx
 * const idle = createIdle(60_000, { initialState: false });
 * return <Show when={idle()}>Are you still there?</Show>;
 * ```
 */
export function createIdle(
  timeout: MaybeAccessor<number>,
  options?: IdleOptions,
): Accessor<boolean> {
  const idle = createValue(accessUntracked(options?.initialState) ?? true);
  const latest = { wait: 0 };
  const timer = oneShotTimer(
    () => {
      idle.update(() => true);
    },
    () => latest.wait,
  );
  createAttachment(
    ({ wait, events }) => {
      latest.wait = wait;
      timer("start");
      return disposeAll([
        watchEvents(
          document,
          events,
          () => {
            idle.update(() => false);
            timer("restart");
          },
          { passive: true },
        ),
        () => timer("stop"),
      ]);
    },
    () => ({ wait: access(timeout), events: access(options?.events) ?? activityEvents }),
  );
  return idle.get;
}
