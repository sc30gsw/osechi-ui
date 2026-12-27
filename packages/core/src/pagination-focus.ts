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
