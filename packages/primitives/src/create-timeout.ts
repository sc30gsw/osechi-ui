import { access, accessUntracked } from "#/src/internal-access.ts";
import { createAttachment } from "#/src/internal-attachment.ts";
import { createBrowserCommand } from "#/src/internal-command.ts";
import { oneShotTimer } from "#/src/internal-timer.ts";
import type { MaybeAccessor } from "#/src/types.ts";

export type TimeoutOptions<Args extends unknown[] = []> = {
  /**
   * Starts the timeout with no arguments once the owner's effects run, and again with the new delay
   * each time `delay` changes, whether or not that timeout still waits. It is read at each of those
   * moments, and a change of it alone starts and cancels nothing. A timeout that `start` began while
   * it was off keeps its wait at the first change of `delay` after it is turned on. Once turned off,
   * the next change of `delay` cancels what waits. Default `false`. A callback that needs arguments
   * cannot take it.
   */
  autoInvoke?: [] extends Args ? MaybeAccessor<boolean> : false;
};

export type TimeoutReturn<Args extends unknown[] = []> = {
  /** Starts the timeout, and passes its arguments to the callback. Does nothing while one waits. */
  readonly start: (...args: Args) => void;
  /** Cancels the timeout that waits, if any. */
  readonly clear: () => void;
};

/**
 * Calls `callback` once, `delay` milliseconds after `start`, with the arguments `start` was given.
 * While a timeout waits, another `start` does nothing, so the first arguments count. The timeout has
 * ended when the callback runs, so the callback can start the next one.
 *
 * `delay` is live and is read when a timeout starts: a change of it leaves a waiting timeout as it
 * is, except as `autoInvoke` says. Both commands do nothing on the server, while the page hydrates
 * and after the owner is disposed, which cancels a waiting timeout.
 *
 * ```ts
 * const { start, clear } = createTimeout(() => setCopied(false), 2000);
 * ```
 */
export function createTimeout<Args extends unknown[] = []>(
  callback: (...args: Args) => void,
  delay: MaybeAccessor<number>,
  options?: TimeoutOptions<Args>,
): TimeoutReturn<Args> {
  const timer = oneShotTimer(callback, () => accessUntracked(delay));
  const send = createBrowserCommand(timer, () => false);
  const stop = () => {
    timer("stop", ...noArguments<Args>());
  };
  createAttachment(
    () => {
      if (!accessUntracked(options?.autoInvoke ?? false)) return () => undefined;
      timer("start", ...noArguments<Args>());
      return stop;
    },
    () => {
      access(options?.autoInvoke ?? false);
      return access(delay);
    },
  );
  return {
    start: (...args) => {
      send("start", ...args);
    },
    clear: () => {
      send("stop", ...noArguments<Args>());
    },
  };
}

function noArguments<Args extends unknown[]>(): Args {
  return [] as unknown[] as Args;
}
