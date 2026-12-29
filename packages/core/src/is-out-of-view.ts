type Edges = Pick<DOMRect, "bottom" | "left" | "right" | "top">;

function areApart(one: Edges, other: Edges): boolean {
  return (
    one.right < other.left ||
    other.right < one.left ||
    one.bottom < other.top ||
    other.bottom < one.top
  );
}

function boxThatMovesWithIt(element: Element): Element | null {
  const { position } = getComputedStyle(element);
  if (position === "fixed") return null;
  return position === "absolute" && element instanceof HTMLElement
    ? element.offsetParent
    : element.parentElement;
}

export function isOutOfView(element: Element): boolean {
  if (!element.isConnected) return false;
  const own = element.getBoundingClientRect();
  const page = document.documentElement;
  const window = { left: 0, top: 0, right: page.clientWidth, bottom: page.clientHeight };
  if (areApart(own, window)) return true;
  for (
    let box = boxThatMovesWithIt(element);
    box !== null && box !== document.body && box !== page;
    box = boxThatMovesWithIt(box)
  ) {
    if (getComputedStyle(box).overflow !== "visible" && areApart(own, box.getBoundingClientRect()))
      return true;
  }
  return false;
}
