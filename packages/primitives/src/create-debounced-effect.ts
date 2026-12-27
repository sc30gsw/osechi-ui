import { type Accessor, createMemo } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { createPace } from "#/src/internal-pace.ts";
import { createPacedEffect } from "#/src/internal-paced-effect.ts";
import type { MaybeAccessor, PacedEffect } from "#/src/types.ts";

export type DebouncedEffectOptions = {
  /** How long, in milliseconds, no change may come before the effect runs. */
  delay: MaybeAccessor<number>;
  /**
   * Run the effect at once for the first change, and drop the changes that follow it until none has
   * come for `delay`. Default `false`.
   */
  leading?: MaybeAccessor<boolean | undefined>;
  /**
   * The longest time, in milliseconds, that changes which keep coming can hold back a run. With
   * `leading`, the latest change that would be dropped runs then. No limit by default.
   */
  maxWait?: MaybeAccessor<number | undefined>;
};

type Settings = {
  readonly delay: number;
  readonly leading: boolean | undefined;
  readonly maxWait: number | undefined;
};

/**
 * Solid's `createEffect`, whose `effect` runs once `source` has kept its value for `delay`
 * milliseconds, with that value. The first value counts as a change, so without `leading` the
 * effect waits at first too. A read that returns the value `source` already held is no change,
 * so a `source` that follows every part of a store gives `deep(store)`. A promise that `source`
 * returns is handed on as it is. `options` is the delay, or an object with it, `leading` and
 * `maxWait`.
 *
 * `effect` may return a function that cleans up. It is called before the next run and when the
 * owner is disposed. A run that waits is dropped when the owner is disposed. A change of an option
 * starts over: the wait begins again with the new options, or with `leading` the effect runs at
 * once. While `source` or an option is still loading, the change waits for it. An error of a run
 * that waited is the browser's to report, so no `<Errored>` shows it. On the server `source` and
 * the options are read, and `effect` does not run.
 *
 * ```tsx
 * createDebouncedEffect(
 *   () => props.query,
 *   (query) => {
 *     const search = new AbortController();
 *     props.onSearch(query, search.signal);
 *     return () => search.abort();
 *   },
 *   300,
 * );
 * ```
 */
export function createDebouncedEffect<T>(
  source: Accessor<T>,
  effect: PacedEffect<T>,
  options: MaybeAccessor<number> | DebouncedEffectOptions,
): void {
  const given = (): DebouncedEffectOptions =>
    typeof options === "object" ? options : { delay: options };
  const settings = createMemo<Settings>((before) => {
    const { delay, leading, maxWait } = given();
    const now = { delay: access(delay), leading: access(leading), maxWait: access(maxWait) };
    const same =
      before !== undefined &&
      before.delay === now.delay &&
      before.leading === now.leading &&
      before.maxWait === now.maxWait;
    return same ? before : now;
  });
  const pace = createPace("debouncedCall", {
    wait: () => settings().delay,
    leading: () => settings().leading,
    maxWait: () => settings().maxWait,
  });
  createPacedEffect(pace, source, effect, settings);
}
