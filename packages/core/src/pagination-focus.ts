import { createEffect } from "solid-js";
import type { FocusPlace } from "#/src/pagination-states.ts";

export function focusedNear(element: Element): Element | null {
  const root = element.getRootNode();
  const inTheRoot = root instanceof ShadowRoot ? root.activeElement : null;
  return inTheRoot ?? element.ownerDocument.activeElement;
}

export function focusFrom(control: Element): FocusPlace {
  const focused = focusedNear(control);
  if (focused === control) return "control";
  return focused === null || focused === control.ownerDocument.body ? "nowhere" : "elsewhere";
}

export function keepFocusWithin(element: () => HTMLElement | undefined, changes: () => unknown) {
  createEffect(
    (): { readonly focused?: HTMLElement } => {
      changes();
      const list = element();
      if (list === undefined) return {};
      const focused = focusedNear(list);
      return focused instanceof HTMLElement && list.contains(focused) ? { focused } : {};
    },
    ({ focused }) => {
      if (focused?.isConnected && focusFrom(focused) === "nowhere") {
        focused.focus({ preventScroll: true });
      }
    },
  );
}
