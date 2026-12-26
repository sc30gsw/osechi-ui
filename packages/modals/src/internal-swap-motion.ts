import { Modal } from "@osechi/core";

const distance = 12;

type Swap = "forward" | "back";

type Shown = { readonly openings: readonly symbol[]; readonly shown: symbol | undefined };

export function swapBetween(before: Shown, after: Shown): Swap | undefined {
  if (before.openings.length === 0 || after.openings.length === 0) return undefined;
  if (after.shown === undefined || before.shown === after.shown) return undefined;
  return before.openings.includes(after.shown) ? "back" : "forward";
}

function hideSidewaysScroll(content: HTMLElement, duration: number): void {
  content.animate({ overflowX: ["hidden", "hidden"] }, duration);
}

export function moveContentIn(root: HTMLElement, swap: Swap): void {
  const content = root.querySelector<HTMLElement>(`.${Modal.Content.classes.root}`);
  const body = root.querySelector<HTMLElement>(`.${Modal.Body.classes.root}`);
  if (content === null || body === null) return;
  const duration = Number.parseFloat(getComputedStyle(content).transitionDuration) * 1000;
  if (!(duration > 0)) return;
  const isRightToLeft = getComputedStyle(body).direction === "rtl";
  const from = (swap === "forward") === isRightToLeft ? -distance : distance;
  hideSidewaysScroll(content, duration);
  body.animate([{ opacity: 0, transform: `translateX(${from}px)` }, {}], {
    duration,
    easing: "cubic-bezier(0, 0, 0.2, 1)",
  });
}
