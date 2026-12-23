import { createEffect, createMemo } from "solid-js";
import { accessUntracked, access } from "#/src/internal-access.ts";
import type { BrowserCallback } from "#/src/internal-browser-value.ts";
import { sameItems } from "#/src/internal-equal.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/**
 * Logs the life of a component to the console, for debugging: `<name> mounted` with `values` once
 * the owner's effects run, `<name> updated` with them each time one of them changes to a different
 * value, and `<name> unmounted` when the owner is disposed. It logs nothing on the server.
 *
 * Pass `values` as an accessor, so that it can follow them. An object that changes in place is the
 * same value.
 *
 * ```ts
 * createLogger("Cart", () => [props.items, total()]);
 * ```
 */
export function createLogger(
  componentName: MaybeAccessor<string>,
  values: MaybeAccessor<readonly unknown[]>,
): void {
  const stage = { event: "mounted" };
  const log: BrowserCallback<[event: string, items: readonly unknown[]], void> = (event, items) =>
    console.log(`${accessUntracked(componentName)} ${event}`, ...items);
  createEffect(
    createMemo(() => access(values), { equals: sameItems }),
    (items) => {
      log(stage.event, items);
      stage.event = "updated";
    },
  );
  createEffect(
    () => undefined,
    () => () => log("unmounted", []),
  );
}
