import { tabStopsIn } from "@osechi/primitives";
import { createEffect, untrack } from "solid-js";
import type { Floating } from "#/src/create-floating.ts";

const isTab = (event: KeyboardEvent) =>
  event.key === "Tab" && !event.defaultPrevented && !event.ctrlKey && !event.metaKey;

const focusedNow = () => {
  let focused = document.activeElement;
  while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement;
  return focused;
};

const standOnInThisPress = (target: HTMLElement) => {
  if (target.hasAttribute("tabindex")) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  setTimeout(() => target.removeAttribute("tabindex"));
};

type HoverCardKeysInput = {
  readonly floating: Floating;
  readonly shown: () => boolean;
  readonly trapsFocus: () => boolean;
};

export function createHoverCardKeys({ floating, shown, trapsFocus }: HoverCardKeysInput): void {
  let cameFrom: HTMLElement | undefined;

  const passOverInThisPress = (card: HTMLElement) => {
    card.inert = true;
    setTimeout(() => {
      if (untrack(shown)) card.inert = false;
    });
  };

  const goBackTo = (target: HTMLElement) => {
    const before = cameFrom?.isConnected && target.contains(cameFrom) ? cameFrom : target;
    before.focus({ preventScroll: true });
    const isThere = before.contains(document.activeElement);
    if (!isThere) standOnInThisPress(target);
    return isThere;
  };

  const pressedOnTheTarget = (event: KeyboardEvent) => {
    const card = untrack(floating.dropdown);
    if (!isTab(event) || event.shiftKey || card === undefined || !untrack(shown)) return;
    const [first] = tabStopsIn(card);
    if (first === undefined) return;
    cameFrom = event.target instanceof HTMLElement ? event.target : undefined;
    event.preventDefault();
    first.focus();
  };

  const pressedInTheCard = (event: KeyboardEvent) => {
    const [target, card] = untrack(() => [floating.target(), floating.dropdown()] as const);
    if (!isTab(event) || target === undefined || card === undefined) return;
    if (untrack(trapsFocus)) return;
    const focused = focusedNow();
    const [edge] = tabStopsIn(card, {
      from: focused ?? undefined,
      backwards: !event.shiftKey,
    });
    if (event.shiftKey) {
      if (focused !== card && focused !== edge) return;
      if (goBackTo(target)) event.preventDefault();
    } else if (focused === edge) {
      goBackTo(target);
      passOverInThisPress(card);
    }
  };

  createEffect(floating.target, (target) => {
    if (target === undefined) return;
    const heard = new AbortController();
    target.addEventListener("keydown", pressedOnTheTarget, heard);
    return () => heard.abort();
  });
  createEffect(floating.dropdown, (card) => {
    if (card === undefined) return;
    const heard = new AbortController();
    card.addEventListener("keydown", pressedInTheCard, heard);
    return () => heard.abort();
  });
}
