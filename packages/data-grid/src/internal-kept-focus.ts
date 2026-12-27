import { type Accessor, createEffect } from "solid-js";

export function createKeptFocus(
  region: Accessor<HTMLElement | undefined>,
  order: Accessor<unknown>,
): void {
  createEffect(
    () => {
      order();
      const active = region()?.ownerDocument.activeElement;
      return region()?.contains(active ?? null) ? (active as HTMLElement) : undefined;
    },
    (before) => {
      const page = before?.ownerDocument;
      if (page?.activeElement === page?.body) before?.focus({ preventScroll: true });
    },
  );
}
