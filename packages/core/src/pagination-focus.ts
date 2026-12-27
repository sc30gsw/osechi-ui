import { createEffect } from "solid-js";
import { type FocusPlace, inThePlaceOf } from "#/src/pagination-states.ts";

export const enabledControls = ":is(button, a[href]):not(:disabled, [data-disabled])";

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

function isFocusLost(from: Element): boolean {
  const { activeElement, body } = from.ownerDocument;
  return activeElement === null || activeElement === body;
}

export function keepFocusWithin(element: () => HTMLElement | undefined, changes: () => unknown) {
  const controls = () => [...(element()?.querySelectorAll<HTMLElement>(enabledControls) ?? [])];
  createEffect(
    () => {
      changes();
      const before = controls();
      const [first] = before;
      const place =
        first === undefined ? -1 : before.findIndex((each) => each === focusedNear(first));
      return { focused: before[place], place };
    },
    ({ focused, place }) => {
      if (focused === undefined || !isFocusLost(focused)) return;
      const now = controls();
      const next = focused.isConnected ? focused : inThePlaceOf(place, now);
      next?.focus({ preventScroll: true });
    },
  );
}
