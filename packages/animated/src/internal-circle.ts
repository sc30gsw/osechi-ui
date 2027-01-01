const newPage = "::view-transition-new(root)";
const layerOfThePage = /^::view-transition-(old|new|group)\(root\)$/;

export function canGrowACircle(): boolean {
  return (
    "startViewTransition" in document &&
    document.visibilityState === "visible" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export type Point = { readonly x: number; readonly y: number };

export function middleOf(element: Element): Point {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
}

function stopTheFadeOfTheBrowser(): void {
  for (const animation of document.documentElement.getAnimations({ subtree: true })) {
    const { effect } = animation;
    const layer = effect !== null && "pseudoElement" in effect ? effect.pseudoElement : null;
    if (typeof layer === "string" && layerOfThePage.test(layer)) animation.cancel();
  }
}

export function growTheNewPageFrom(middle: Point, duration: number): void {
  stopTheFadeOfTheBrowser();
  const toTheFarthestCorner = Math.hypot(
    Math.max(middle.x, innerWidth - middle.x),
    Math.max(middle.y, innerHeight - middle.y),
  );
  const circle = (radius: number) => `circle(${radius}px at ${middle.x}px ${middle.y}px)`;
  document.documentElement.animate(
    { clipPath: [circle(0), circle(toTheFarthestCorner)] },
    { duration, easing: "ease-in-out", pseudoElement: newPage },
  );
}
