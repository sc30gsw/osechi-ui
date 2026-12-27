import type { IndicatorPlace } from "#/src/floating-indicator-states.ts";

export function elementsUpFrom(element: Element): readonly Element[] {
  const root = element.getRootNode();
  const around =
    element.assignedSlot ?? element.parentElement ?? (root instanceof ShadowRoot && root.host);
  return around ? [element, ...elementsUpFrom(around)] : [element];
}

function elementsBetween(target: Element, parent: Element): readonly Element[] {
  const up = elementsUpFrom(target);
  return up.includes(parent) ? up.slice(1, up.indexOf(parent)) : [];
}

export function elementsThatMove(target: Element, parent: Element): ReadonlySet<Element> {
  const between = elementsBetween(target, parent);
  return new Set([
    target,
    ...between.flatMap((element) => [element, ...element.children]),
    parent,
    ...parent.children,
  ]);
}

export function rootsAround(element: Element): ReadonlySet<Node> {
  return new Set(elementsUpFrom(element).map((each) => each.getRootNode()));
}

function cornerOf(element: HTMLElement): { top: number; left: number } {
  const corner = { top: element.offsetTop, left: element.offsetLeft };
  for (
    let around = element.offsetParent;
    around instanceof HTMLElement;
    around = around.offsetParent
  ) {
    corner.top += around.offsetTop + around.clientTop;
    corner.left += around.offsetLeft + around.clientLeft;
  }
  return corner;
}

export function placeOver(target: HTMLElement, parent: HTMLElement): IndicatorPlace | undefined {
  if (target.getClientRects().length === 0) return undefined;
  const [inner, outer] = [cornerOf(target), cornerOf(parent)];
  const place = {
    top: inner.top - outer.top - parent.clientTop,
    left: inner.left - outer.left - parent.clientLeft,
    width: target.offsetWidth,
    height: target.offsetHeight,
  };
  for (const around of elementsBetween(target, parent)) {
    place.top -= around.scrollTop;
    place.left -= around.scrollLeft;
  }
  return place;
}

const movedProperties = ["height", "transform", "width"];

export function slideOf(element: HTMLElement | undefined): CSSTransition[] {
  if (element === undefined) return [];
  getComputedStyle(element).getPropertyValue("transform");
  return element
    .getAnimations()
    .filter(
      (animation): animation is CSSTransition =>
        animation instanceof CSSTransition &&
        movedProperties.includes(animation.transitionProperty),
    );
}
