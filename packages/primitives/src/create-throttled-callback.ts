import { createPace } from "#/src/internal-pace.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/**
 * A function that runs `callback` at most once every `wait` milliseconds. The first call runs at
 * once. Of the calls that come during the wait after a run, the last one runs when it ends, and
 * another wait starts.
 *
 * `wait` is read each time a wait starts. A call that has not run yet is dropped when the owner is
 * disposed. A call on the server, or in a cleanup beside this one as the owner is disposed, does
 * nothing. In a production build, a cleanup of a scope made after it, such as a `<Show>` below, can
 * still run the callback. A call made while `wait` is still loading throws Solid's `NotReadyError`
 * and changes nothing. When `callback` throws, the next call runs at once.
 *
 * ```tsx
 * const track = createThrottledCallback((x: number) => props.onMove(x), 100);
 * return <div onPointerMove={(event) => track(event.clientX)} />;
 * ```
 */
export function createThrottledCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  wait: MaybeAccessor<number>,
): (...args: Args) => void {
  const { call } = createPace("throttle", { wait });
  return (...args) => call(() => callback(...args));
}
