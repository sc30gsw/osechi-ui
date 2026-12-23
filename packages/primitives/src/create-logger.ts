import { createEffect, createMemo } from "solid-js";
import { access } from "#/src/internal-access.ts";
import { sameItems } from "#/src/internal-equal.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/**
 * Logs the life of a component to the console, for debugging: `<name> mounted` with `values` once
 * the owner's effects run, `<name> updated` with them each time one of them changes to a different
 * value, and `<name> unmounted` when the owner is disposed. It logs nothing on the server.
 *
 * Pass `values` as an accessor, so that it can follow them. An object among them that changes in
 * place is the same value. While the name or a value is still loading it logs nothing, and an owner
 * disposed before the first line logs no `unmounted`.
 *
 * ```ts
 * createLogger("Cart", () => [props.items, total()]);
 * ```
 */
export function createLogger(
  componentName: MaybeAccessor<string>,
  values: MaybeAccessor<readonly unknown[]>,
): void {
  const logged: { last?: { name: string; items: readonly unknown[] } } = {};
  createEffect(
    createMemo(() => ({ name: access(componentName), items: [...access(values)] })),
    (current) => {
      const { last } = logged;
      logged.last = current;
      if (last && sameItems(last.items, current.items)) return;
      console.log(`${current.name} ${last ? "updated" : "mounted"}`, ...current.items);
    },
  );
  createEffect(
    () => undefined,
    () => () => {
      if (logged.last) console.log(`${logged.last.name} unmounted`);
    },
  );
}
