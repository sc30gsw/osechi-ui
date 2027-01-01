import { middleOf } from "#/src/internal-circle.ts";
import {
  type CoveredPress,
  coveredPressAfter,
  type CoveredPressEvent,
  hearsPresses,
  noCoveredPress,
} from "#/src/internal-covered-press.ts";

const wholePixelAsInAClick = Math.floor;

function isOver(element: Element, event: MouseEvent): boolean {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return (
    event.clientX >= wholePixelAsInAClick(left) &&
    event.clientX < right &&
    event.clientY >= wholePixelAsInAClick(top) &&
    event.clientY < bottom
  );
}

const isOnTheCover = (event: Event) => event.target === document.documentElement;
const makesWebKitClickOnATap = () => undefined;
const isFromAPointer = (click: MouseEvent) => click.detail > 0;

function isOnTop(button: HTMLElement): boolean {
  const { x, y } = middleOf(button);
  const root = button.getRootNode();
  const hit =
    "elementFromPoint" in root && typeof root.elementFromPoint === "function"
      ? root.elementFromPoint(x, y)
      : null;
  return button.contains(hit);
}

export function createCoveredPresses() {
  let press: CoveredPress = noCoveredPress;
  let listening: AbortController | undefined;
  const take = (event: CoveredPressEvent) => {
    press = coveredPressAfter(press, event);
    if (hearsPresses(press)) return;
    listening?.abort();
    listening = undefined;
  };
  const listenFor = (button: HTMLElement) => {
    listening = new AbortController();
    const options = { capture: true, signal: listening.signal };
    const isHeldOnTheCover = (event: Event) => press.held && isOnTheCover(event);
    const keepFromThePage = (event: Event) => {
      if (isHeldOnTheCover(event)) event.stopImmediatePropagation();
    };
    window.addEventListener(
      "pointerdown",
      (event) => {
        const isOnTheButton = isOnTheCover(event) || event.composedPath().includes(button);
        const isAPress = event.button === 0 && isOnTheButton && isOver(button, event);
        take(isAPress ? "down" : "down elsewhere");
        if (press.held) button.setPointerCapture(event.pointerId);
        keepFromThePage(event);
      },
      options,
    );
    window.addEventListener("touchstart", keepFromThePage, { ...options, passive: true });
    window.addEventListener(
      "mousedown",
      (event) => {
        if (isHeldOnTheCover(event)) event.preventDefault();
        keepFromThePage(event);
      },
      options,
    );
    window.addEventListener("pointercancel", () => take("release"), options);
    const handOn = (event: MouseEvent) => {
      if (!press.held || !isFromAPointer(event)) return;
      take("release");
      const isOnTheButton = isOver(button, event);
      if (isOnTheButton && !isOnTheCover(event)) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      if (isOnTheButton) button.click();
    };
    window.addEventListener("click", handOn, options);
    document.documentElement.addEventListener("click", makesWebKitClickOnATap, options);
  };
  return {
    cover: (button: HTMLElement, click: MouseEvent) => {
      const isSeen = isFromAPointer(click) || isOnTop(button);
      if (!hearsPresses(press) && isSeen) listenFor(button);
      take("cover");
    },
    uncover: () => take("uncover"),
  };
}
