import { createEffect, createRenderEffect } from "solid-js";
import { type FocusPlace, inThePlaceOf } from "#/src/pagination-states.ts";

export const enabledControls = ":is(button, a[href]):not(:disabled, [data-disabled])";

export function focusedNear(element: Element): Element | null {
  const root = element.getRootNode();
  const inTheRoot = "host" in root ? (root as ShadowRoot).activeElement : null;
  return inTheRoot ?? element.ownerDocument.activeElement;
}

export function focusFrom(control: Element): FocusPlace {
  const focused = focusedNear(control);
  if (focused === control) return "control";
  return focused === null || focused === control.ownerDocument.body ? "nowhere" : "elsewhere";
}

export function keepFocusWithin(element: () => HTMLElement | undefined, changes: () => unknown) {
  const controls = () => [...(element()?.querySelectorAll<HTMLElement>(enabledControls) ?? [])];
  let place = -1;
  let focused: HTMLElement | undefined;
  createRenderEffect(changes, () => {
    const before = controls();
    place = before.findIndex((control) => focusFrom(control) === "control");
    focused = before[place];
  });
  createEffect(changes, () => {
    if (focused === undefined || focusFrom(focused) !== "nowhere") return;
    const next = focused.isConnected ? focused : inThePlaceOf(place, controls());
    next?.focus({ preventScroll: true });
  });
}
