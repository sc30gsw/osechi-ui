import { type Accessor, createEffect, createRenderEffect } from "solid-js";

function deepestFocusIn(region: HTMLElement): Element | null {
  const root = region.getRootNode() as Document | ShadowRoot;
  if (!region.contains(root.activeElement)) return null;
  let focused = root.activeElement;
  while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
  return focused;
}

export function createKeptFocus(
  region: Accessor<HTMLElement | undefined>,
  whatMovesElements: Accessor<unknown>,
): void {
  let focused: Element | null = null;
  createRenderEffect(whatMovesElements, () => {
    const within = region();
    focused = within ? deepestFocusIn(within) : null;
  });
  createEffect(whatMovesElements, () => {
    const page = focused?.ownerDocument;
    if (page?.activeElement === page?.body) {
      (focused as HTMLElement | null)?.focus({ preventScroll: true });
    }
    focused = null;
  });
}
