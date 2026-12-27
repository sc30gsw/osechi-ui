import { flush } from "solid-js";

export function isLink(tab: Element): boolean {
  return tab.matches("a[href]");
}

export function leavesTheWindow(tab: Element): boolean {
  const target = tab.getAttribute("target");
  return tab.hasAttribute("download") || (target !== null && target !== "" && target !== "_self");
}

export function opensElsewhere(event: MouseEvent & { currentTarget: Element }): boolean {
  if (!isLink(event.currentTarget)) return false;
  const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  return modified || leavesTheWindow(event.currentTarget);
}

export function followLink(tab: HTMLElement): void {
  let followed = false;
  const showThePanel = (event: MouseEvent) => {
    followed = !event.defaultPrevented;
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
    window.addEventListener("hashchange", keepFocus, { once: true });
  }
}
