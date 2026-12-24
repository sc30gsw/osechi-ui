import { type Accessor, createSignal } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { createPace } from "#/src/internal-pace.ts";
import type { MaybeAccessor } from "#/src/types.ts";

export type DebouncedCallbackOptions = {
  /** How long, in milliseconds, no call may come before the last one runs. */
  delay: MaybeAccessor<number>;
  /** Run a waiting call when the owner is disposed, instead of dropping it. Default `false`. */
  flushOnUnmount?: MaybeAccessor<boolean | undefined>;
  /**
   * Run the first call at once, and drop the calls that follow it until none has come for `delay`.
   * Default `false`.
   */
  leading?: MaybeAccessor<boolean | undefined>;
  /**
   * The longest time, in milliseconds, that calls which keep coming can hold back a run. With
   * `leading`, the latest call that would be dropped runs then. No limit by default.
   */
  maxWait?: MaybeAccessor<number | undefined>;
};

export type DebouncedCallback<Args extends unknown[]> = ((...args: Args) => void) & {
  /** Runs the waiting call now. Without one, it only ends the wait. */
  readonly flush: () => void;
  /** Drops the waiting call and ends the wait, so with `leading` the next call runs at once. */
  readonly cancel: () => void;
  /**
   * Whether a call waits to run, or with `leading` to be dropped. It changes at Solid's next flush.
   */
  readonly isPending: Accessor<boolean>;
};

/**
 * A function that runs `callback` once calls have stopped for `delay` milliseconds, with the
 * arguments of the last call. `options` is that delay, or an object with it and `leading`,
 * `maxWait` and `flushOnUnmount`.
 *
 * `leading` is read at the first call after a quiet time, `delay` at each call, `maxWait` when its
 * time starts and `flushOnUnmount` when the owner is disposed. A change of them leaves a waiting
 * call as it is. While `delay` is still loading a call throws Solid's `NotReadyError` and changes
 * nothing, and any other option that is still loading has its default. A waiting call is dropped
 * when the owner is disposed, unless `flushOnUnmount` is `true`. A call, a `flush` or a `cancel`
 * does nothing on the server, or in a cleanup beside this one as the owner is disposed. In a
 * production build, a cleanup of a scope made after it, such as a `<Show>` below, can still run or
 * drop the waiting call. When a leading call throws, the next call runs at once.
 *
 * ```tsx
 * const save = createDebouncedCallback((text: string) => props.onSave(text), 500);
 * return <textarea onInput={(event) => save(event.currentTarget.value)} onBlur={save.flush} />;
 * ```
 */
export function createDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  options: MaybeAccessor<number> | DebouncedCallbackOptions,
): DebouncedCallback<Args> {
  const settings = (): DebouncedCallbackOptions =>
    typeof options === "object" ? options : { delay: options };
  const [isPending, setPending] = createSignal(false, { ownedWrite: true });
  const { call, flush, cancel } = createPace("debouncedCall", {
    wait: () => access(settings().delay),
    leading: () => access(settings().leading),
    maxWait: () => access(settings().maxWait),
    flushOnDispose: () => access(settings().flushOnUnmount),
    onWaitingChange: (next) => {
      setPending(next);
    },
  });
  return Object.assign((...args: Args) => call(() => callback(...args)), {
    flush,
    cancel,
    isPending,
  });
}
