import { startPendingTransitions } from "#/src/after-transitions.ts";

export const tabMeasures = [
  "--active-tab-left",
  "--active-tab-right",
  "--active-tab-top",
  "--active-tab-bottom",
  "--active-tab-width",
  "--active-tab-height",
] as const;

export function placeOverTab(mark: HTMLElement, tab: HTMLElement): void {
  const list = mark.offsetParent;
  const [over] = tab.getClientRects();
  if (!(list instanceof HTMLElement) || over === undefined) return;
  const inside = list.getBoundingClientRect();
  const scaleX = inside.width / list.offsetWidth;
  const scaleY = inside.height / list.offsetHeight;
  const place: Partial<Record<(typeof tabMeasures)[number], number>> = {
    "--active-tab-left": (over.left - inside.left) / scaleX - list.clientLeft + list.scrollLeft,
    "--active-tab-top": (over.top - inside.top) / scaleY - list.clientTop + list.scrollTop,
    "--active-tab-width": over.width / scaleX,
    "--active-tab-height": over.height / scaleY,
  };
  for (const [name, length] of Object.entries(place)) mark.style.setProperty(name, `${length}px`);
  startPendingTransitions(mark);
}
