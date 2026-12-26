import { Modal } from "@osechi/core";

const reducedMotion = "(prefers-reduced-motion: reduce)";
const distance = 12;
const defaultDuration = 200;

export type Swap = "forward" | "back";

type Shown = { readonly modals: readonly unknown[]; readonly shown: symbol | undefined };

export function swapBetween(before: Shown, after: Shown): Swap | undefined {
  if (before.modals.length === 0 || after.modals.length === 0) return undefined;
  if (before.shown === after.shown) return undefined;
  return after.modals.length < before.modals.length ? "back" : "forward";
}

export function moveContentIn(root: HTMLElement, swap: Swap, duration = defaultDuration): void {
  if (duration <= 0 || matchMedia(reducedMotion).matches) return;
  const body = root.querySelector<HTMLElement>(`.${Modal.Body.classes.root}`);
  if (body === null) return;
  const isRightToLeft = getComputedStyle(body).direction === "rtl";
  const from = (swap === "forward") === isRightToLeft ? -distance : distance;
  body.parentElement?.animate({ overflowX: ["hidden", "hidden"] }, duration);
  body.animate([{ opacity: 0, transform: `translateX(${from}px)` }, {}], {
    duration,
    easing: "cubic-bezier(0, 0, 0.2, 1)",
  });
}
