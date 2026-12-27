import type { IndicatorPlace } from "#/src/floating-indicator-states.ts";

function scaleOf(drawn: number, laidOut: number): number {
  return !laidOut || Math.abs(drawn - laidOut) < 1 ? 1 : drawn / laidOut;
}

export function placeOver(target: HTMLElement, parent: HTMLElement): IndicatorPlace | undefined {
  if (target.getClientRects().length === 0) return undefined;
  const drawn = target.getBoundingClientRect();
  const around = parent.getBoundingClientRect();
  const across = scaleOf(around.width, parent.offsetWidth);
  const down = scaleOf(around.height, parent.offsetHeight);
  if (across === 0 || down === 0) return undefined;
  return {
    top: (drawn.top - around.top) / down - parent.clientTop + parent.scrollTop,
    left: (drawn.left - around.left) / across - parent.clientLeft + parent.scrollLeft,
    width: drawn.width / across,
    height: drawn.height / down,
  };
}

const movedProperties = ["height", "transform", "width"];

export function moveAtOnce(element: HTMLElement | undefined): void {
  if (element === undefined) return;
  getComputedStyle(element).getPropertyValue("transform");
  for (const animation of element.getAnimations()) {
    if (
      animation instanceof CSSTransition &&
      movedProperties.includes(animation.transitionProperty)
    ) {
      animation.cancel();
    }
  }
}
