import { flush } from "solid-js";

function modified(event: KeyboardEvent | MouseEvent): boolean {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

export function isLink(tab: Element): boolean {
  return tab.matches("a[href]");
}

export function leavesTheWindow(tab: Element): boolean {
  const target = tab.getAttribute("target");
  return tab.hasAttribute("download") || (target !== null && target !== "" && target !== "_self");
}

export function opensElsewhere(event: MouseEvent & { currentTarget: Element }): boolean {
  if (!isLink(event.currentTarget)) return false;
  return modified(event) || leavesTheWindow(event.currentTarget);
}

function returnFocusOnceTheHashChanges(giveBack: () => void): void {
  const waiting = new AbortController();
  const { signal } = waiting;
  const stop = () => waiting.abort();
  window.addEventListener("focusin", stop, { signal });
  window.addEventListener("pointerdown", stop, { signal, capture: true });
  window.addEventListener(
    "hashchange",
    () => {
      stop();
      giveBack();
    },
    { signal },
  );
}

export function followLink(tab: HTMLElement): void {
  let followed = false;
  const showThePanel = (event: MouseEvent) => {
    followed = !event.defaultPrevented && !leavesTheWindow(tab);
    flush();
  };
  window.addEventListener("click", showThePanel);
  try {
    tab.click();
  } finally {
    window.removeEventListener("click", showThePanel);
  }
  const keepFocus = () => {
    const { activeElement, body } = tab.ownerDocument;
    if (activeElement === null || activeElement === body) tab.focus({ preventScroll: true });
  };
  keepFocus();
  if (followed && tab instanceof HTMLAnchorElement && tab.hash !== location.hash) {
    returnFocusOnceTheHashChanges(keepFocus);
  }
}

export function pressesALink(event: KeyboardEvent & { currentTarget: HTMLElement }): boolean {
  const { key, target, currentTarget, defaultPrevented } = event;
  const presses = (key === " " || key === "Enter") && !modified(event) && !defaultPrevented;
  return presses && target === currentTarget && isLink(currentTarget);
}
