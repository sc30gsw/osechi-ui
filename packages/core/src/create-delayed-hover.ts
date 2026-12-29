import { onCleanup, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { askedAfter, type HoverRequest } from "#/src/delayed-hover-states.ts";

/** @public */
export type DelayedHoverOptions = {
  /** Called when the content should open. It is read when it is called. */
  open: () => void;
  /** Called when the content should close. It is read when it is called. */
  close: () => void;
  /** Milliseconds from `openDropdown` to `open`. Without it, or with `0`, `open` runs at once. */
  openDelay?: MaybeAccessor<number | undefined>;
  /** Milliseconds from `closeDropdown` to `close`. Without it, or with `0`, `close` runs at once. */
  closeDelay?: MaybeAccessor<number | undefined>;
};

/** @public */
export type DelayedHoverHandlers = {
  readonly openDropdown: () => void;
  readonly closeDropdown: () => void;
  /** Drops the call that still waits, for content that opens or closes another way. */
  readonly clearTimeouts: () => void;
};

/**
 * Opens and closes content after a delay as the pointer comes and goes. Each call drops the one
 * that still waits, so a pointer that leaves before `openDelay` ends opens nothing, and one that
 * comes back before `closeDelay` ends keeps the content open. A delay is read at each call, and a
 * change of it leaves a call that already waits as it is. Once the owner is disposed nothing that
 * waits runs, and a later call does nothing.
 *
 * ```tsx
 * const { openDropdown, closeDropdown } = createDelayedHover({ open, close, closeDelay: 150 });
 * <button onMouseEnter={openDropdown} onMouseLeave={closeDropdown}>
 * ```
 * @public
 */
export function createDelayedHover(options: DelayedHoverOptions): DelayedHoverHandlers {
  const waiting: { timer: ReturnType<typeof setTimeout> | undefined } = { timer: undefined };
  const owner = { live: true };
  const run = (request: HoverRequest) => {
    if (request === "open") options.open();
    else options.close();
  };
  const ask = (request: HoverRequest, delayNow: () => number | undefined) => {
    if (!owner.live) return;
    const delay = untrack(delayNow);
    clearTimeout(waiting.timer);
    const { runs, waits } = askedAfter(request, delay);
    if (waits !== undefined) waiting.timer = setTimeout(() => run(waits), delay);
    if (runs !== undefined) run(runs);
  };
  const clearTimeouts = () => clearTimeout(waiting.timer);
  onCleanup(() => {
    owner.live = false;
    clearTimeout(waiting.timer);
  });
  return {
    openDropdown: () => ask("open", () => access(options.openDelay)),
    closeDropdown: () => ask("close", () => access(options.closeDelay)),
    clearTimeouts,
  };
}
