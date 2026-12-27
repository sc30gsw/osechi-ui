export type Edge = "top" | "right" | "bottom" | "left";

export type Axis = "x" | "y";

export function axisOf(edge: Edge): Axis {
  return edge === "top" || edge === "bottom" ? "y" : "x";
}

export const closesToward = {
  top: [0, -1],
  right: [1, 0],
  bottom: [0, 1],
  left: [-1, 0],
} as const satisfies Record<Edge, readonly [number, number]>;

export const opposite = {
  top: "bottom",
  right: "left",
  bottom: "top",
  left: "right",
} as const satisfies Record<Edge, Edge>;

const pixels = (value: string) => Number.parseFloat(value) || 0;

export function placeOf(element: HTMLElement, edge: Edge, snaps: boolean) {
  const box = element.getBoundingClientRect();
  const shown = axisOf(edge) === "y" ? box.height : box.width;
  const style = getComputedStyle(element);
  if (snaps) {
    const offset = pixels(style.getPropertyValue(opposite[edge]));
    return { offset, size: shown + offset };
  }
  const [x = "0", y = "0"] = style.translate.split(" ");
  const [towardX, towardY] = closesToward[edge];
  return { offset: Math.max(0, pixels(x) * towardX + pixels(y) * towardY), size: shown };
}

const keepsItsPress = [
  "input",
  "textarea",
  "select",
  "button",
  "a",
  "dialog",
  "[contenteditable]:not([contenteditable=false])",
  "[role=dialog]",
  "[role=alertdialog]",
  "[role=slider]",
  "[role=scrollbar]",
  "[role=separator]",
  "[draggable=true]",
  "[data-drawer-no-swipe]",
].join();

const panAlong = { x: /pan-(x|left|right)/, y: /pan-(y|up|down)/ } as const;

function claimsTheAxis(element: Element, axis: Axis): boolean {
  const { touchAction } = getComputedStyle(element);
  return !["", "auto", "manipulation"].includes(touchAction) && !panAlong[axis].test(touchAction);
}

function* upTo(boundary: Element, from: EventTarget | null): Generator<Element> {
  let element = from instanceof Element ? from : null;
  while (element !== null && element !== boundary) {
    yield element;
    element = element.parentElement;
  }
}

function scrollsAlong(element: Element, axis: Axis): boolean {
  const { overflowX, overflowY } = getComputedStyle(element);
  const [overflow, content, shown] =
    axis === "y"
      ? [overflowY, element.scrollHeight, element.clientHeight]
      : [overflowX, element.scrollWidth, element.clientWidth];
  return (overflow === "auto" || overflow === "scroll") && content > shown;
}

function isAtItsEdge(element: Element, edge: Edge): boolean {
  const restBelow = element.scrollHeight - element.clientHeight - element.scrollTop;
  if (edge === "bottom") return element.scrollTop <= 0;
  if (edge === "top") return restBelow < 1;
  const hidden = element.scrollWidth - element.clientWidth;
  const passed =
    getComputedStyle(element).direction === "rtl"
      ? hidden + element.scrollLeft
      : element.scrollLeft;
  return edge === "right" ? passed <= 0 : hidden - passed < 1;
}

export function canPullFrom(boundary: Element, target: EventTarget | null, edge: Edge): boolean {
  const axis = axisOf(edge);
  const between = [...upTo(boundary, target)];
  if (between.some((element) => element.matches(keepsItsPress) || claimsTheAxis(element, axis))) {
    return false;
  }
  const scroller = between.find((element) => scrollsAlong(element, axis));
  return scroller === undefined || isAtItsEdge(scroller, edge);
}
