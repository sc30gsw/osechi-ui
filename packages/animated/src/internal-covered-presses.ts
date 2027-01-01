import {
  type CoveredPress,
  coveredPressAfter,
  type CoveredPressEvent,
  hearsPresses,
  noCoveredPress,
} from "#/src/internal-covered-press.ts";

function isOver(element: Element, event: MouseEvent): boolean {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  return (
    event.clientX >= left && event.clientX < right && event.clientY >= top && event.clientY < bottom
  );
}

const isOnTheCover = (event: Event) => event.target === document.documentElement;
const isFromAPointer = (click: MouseEvent) => click.detail > 0;

function isOnTop(button: HTMLElement): boolean {
  const { left, top, width, height } = button.getBoundingClientRect();
  const root = button.getRootNode();
  const hit =
    "elementFromPoint" in root && typeof root.elementFromPoint === "function"
      ? root.elementFromPoint(left + width / 2, top + height / 2)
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
    const keepFromThePage = (event: Event) => {
      if (press.held && isOnTheCover(event)) event.stopImmediatePropagation();
    };
    window.addEventListener(
      "pointerdown",
      (event) => {
        const isOnTheButton = isOnTheCover(event) || event.composedPath().includes(button);
        take(isOnTheButton && isOver(button, event) ? "down" : "down elsewhere");
        if (press.held) button.setPointerCapture(event.pointerId);
        keepFromThePage(event);
      },
      options,
    );
    window.addEventListener("touchstart", keepFromThePage, { ...options, passive: true });
    window.addEventListener(
      "mousedown",
      (event) => {
        if (press.held && isOnTheCover(event)) event.preventDefault();
        keepFromThePage(event);
      },
      options,
    );
    window.addEventListener("pointercancel", () => take("release"), options);
    window.addEventListener(
      "click",
      (event) => {
        if (!press.held || !isFromAPointer(event)) return;
        take("release");
        const isOnTheButton = isOver(button, event);
        if (isOnTheButton && !isOnTheCover(event)) return;
        event.stopImmediatePropagation();
        event.preventDefault();
        if (isOnTheButton) button.click();
      },
      options,
    );
  };
  return {
    cover: (button: HTMLElement) => {
      if (!hearsPresses(press) && isOnTop(button)) listenFor(button);
      take("cover");
    },
    uncover: () => take("uncover"),
  };
}
