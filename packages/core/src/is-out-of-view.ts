type Edges = Pick<DOMRect, "bottom" | "left" | "right" | "top">;

const isBeside = (one: Edges, other: Edges) => one.right < other.left || other.right < one.left;

const isAboveOrBelow = (one: Edges, other: Edges) =>
  one.bottom < other.top || other.bottom < one.top;

function boxThatMovesWithIt(element: Element, { position }: CSSStyleDeclaration): Element | null {
  if (position === "fixed") return null;
  return position === "absolute" && element instanceof HTMLElement
    ? element.offsetParent
    : element.parentElement;
}

function isCutOffBy(box: Element, style: CSSStyleDeclaration, own: Edges): boolean {
  if (style.display === "inline" || style.display === "contents") return false;
  const edges = box.getBoundingClientRect();
  return (
    (style.overflowX !== "visible" && isBeside(own, edges)) ||
    (style.overflowY !== "visible" && isAboveOrBelow(own, edges))
  );
}

export function isOutOfView(element: Element): boolean {
  if (element.getClientRects().length === 0) return true;
  const own = element.getBoundingClientRect();
  const { body, documentElement: page } = document;
  const window = { left: 0, top: 0, right: page.clientWidth, bottom: page.clientHeight };
  if (isBeside(own, window) || isAboveOrBelow(own, window)) return true;
  let box = boxThatMovesWithIt(element, getComputedStyle(element));
  while (box !== null && box !== body && box !== page) {
    const style = getComputedStyle(box);
    if (isCutOffBy(box, style, own)) return true;
    box = boxThatMovesWithIt(box, style);
  }
  return false;
}
