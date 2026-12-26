import { Modal } from "@osechi/core";

const distance = 12;

type Swap = "forward" | "back";

type Shown = { readonly modals: readonly unknown[]; readonly shown: symbol | undefined };

export function swapBetween(before: Shown, after: Shown): Swap | undefined {
  if (before.modals.length === 0 || after.modals.length === 0) return undefined;
  if (before.shown === after.shown) return undefined;
  return after.modals.length < before.modals.length ? "back" : "forward";
}

function hideSidewaysScroll(content: HTMLElement, duration: number): void {
  content.animate({ overflowX: ["hidden", "hidden"] }, duration);
}

export function moveContentIn(root: HTMLElement, swap: Swap): void {
  const content = root.querySelector<HTMLElement>(`.${Modal.Content.classes.root}`);
  const body = root.querySelector<HTMLElement>(`.${Modal.Body.classes.root}`);
  if (content === null || body === null) return;
  const duration = Number.parseFloat(getComputedStyle(content).transitionDuration) * 1000;
  if (duration === 0) return;
  const isRightToLeft = getComputedStyle(body).direction === "rtl";
  const from = (swap === "forward") === isRightToLeft ? -distance : distance;
  hideSidewaysScroll(content, duration);
  body.animate([{ opacity: 0, transform: `translateX(${from}px)` }, {}], {
    duration,
    easing: "cubic-bezier(0, 0, 0.2, 1)",
  });
}
