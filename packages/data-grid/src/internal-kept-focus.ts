import { type Accessor, createEffect, createRenderEffect } from "solid-js";

export function deepestFocusIn(region: HTMLElement): Element | null {
  const { activeElement = null } = region.getRootNode() as Partial<DocumentOrShadowRoot>;
  let focused = region.contains(activeElement) ? activeElement : null;
  while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
  return focused;
}

export function createKeptFocus(
  region: Accessor<HTMLElement | undefined>,
  whatMovesElements: Accessor<unknown>,
): void {
  let focusedBeforeTheMove: Element | null = null;
  createRenderEffect(
    whatMovesElements,
    () => {
      const within = region();
      focusedBeforeTheMove = within ? deepestFocusIn(within) : null;
    },
    { ssrSource: "client" },
  );
  createEffect(whatMovesElements, () => {
    const focused: (Element & Partial<HTMLOrSVGElement>) | null = focusedBeforeTheMove;
    focusedBeforeTheMove = null;
    if (!focused) return;
    const page = focused.ownerDocument;
    if (page.activeElement === page.body) focused.focus?.({ preventScroll: true });
  });
}
