import { onCleanup } from "solid-js";
import type { PaginationEdge } from "#/src/pagination-states.ts";

export type PressedEdge = {
  readonly is: (edge: PaginationEdge) => boolean;
  readonly remember: (edge: PaginationEdge, control: HTMLElement) => void;
  readonly forget: () => void;
};

export function createPressedEdge(): PressedEdge {
  let pressed: { readonly edge: PaginationEdge; readonly waits: AbortController } | undefined;
  const forget = () => {
    pressed?.waits.abort();
    pressed = undefined;
  };
  onCleanup(forget);
  return {
    is: (edge) => pressed?.edge === edge,
    remember: (edge, control) => {
      forget();
      const waits = new AbortController();
      pressed = { edge, waits };
      const { signal } = waits;
      const page = control.ownerDocument;
      page.addEventListener("focusin", forget, { capture: true, signal });
      page.addEventListener("pointerdown", forget, { capture: true, signal });
      control.addEventListener(
        "focusout",
        ({ relatedTarget }) => {
          if (relatedTarget !== null) forget();
        },
        { signal },
      );
    },
    forget,
  };
}
