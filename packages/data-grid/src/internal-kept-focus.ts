import { type Accessor, createEffect, createRenderEffect } from "solid-js";

function deepestFocusIn(region: HTMLElement): HTMLElement | SVGElement | undefined {
  const root = region.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot)) return undefined;
  if (!region.contains(root.activeElement)) return undefined;
  let focused = root.activeElement;
  while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
  return focused instanceof HTMLElement || focused instanceof SVGElement ? focused : undefined;
}

export function createKeptFocus(
  region: Accessor<HTMLElement | undefined>,
  whatMovesElements: Accessor<unknown>,
): void {
  let focusedBeforeTheMove: HTMLElement | SVGElement | undefined;
  createRenderEffect(
    whatMovesElements,
    () => {
      const within = region();
      focusedBeforeTheMove = within && deepestFocusIn(within);
    },
    { ssrSource: "client" },
  );
  createEffect(whatMovesElements, () => {
    const focused = focusedBeforeTheMove;
    focusedBeforeTheMove = undefined;
    if (!focused) return;
    const page = focused.ownerDocument;
    if (page.activeElement === page.body) focused.focus({ preventScroll: true });
  });
}
