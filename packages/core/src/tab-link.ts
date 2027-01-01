import { flush } from "solid-js";
import { holdsAModifier } from "#/src/modifier-keys.ts";

export function isLink(tab: Element): tab is HTMLAnchorElement {
  return tab.matches("a[href]");
}

export function leavesTheWindow(tab: Element): boolean {
  const target = tab.getAttribute("target");
  return tab.hasAttribute("download") || (target !== null && target !== "" && target !== "_self");
}

export function opensElsewhere(event: MouseEvent & { currentTarget: Element }): boolean {
  if (!isLink(event.currentTarget)) return false;
  return holdsAModifier(event) || leavesTheWindow(event.currentTarget);
}

export function followLink(tab: HTMLAnchorElement): void {
  const showThePanel = () => flush();
  window.addEventListener("click", showThePanel);
  try {
    tab.click();
  } finally {
    window.removeEventListener("click", showThePanel);
  }
  const { activeElement, body } = tab.ownerDocument;
  if (activeElement === body) tab.focus({ preventScroll: true });
}

export function linkPressedBy(
  event: KeyboardEvent & { currentTarget: HTMLElement },
): HTMLAnchorElement | undefined {
  const { key, target, currentTarget, defaultPrevented } = event;
  const presses = (key === " " || key === "Enter") && !holdsAModifier(event) && !defaultPrevented;
  return presses && target === currentTarget && isLink(currentTarget) ? currentTarget : undefined;
}
