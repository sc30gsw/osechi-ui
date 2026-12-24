import type { CarouselOrientation } from "#/src/internal-carousel-states.ts";
import { valueAt } from "#/src/internal-value-at.ts";

const inputsWithoutArrowKeys =
  '[type="button" i], [type="checkbox" i], [type="color" i], [type="file" i], [type="image" i], [type="reset" i], [type="submit" i]';

const elementsWithArrowKeys = `input:not(${inputsWithoutArrowKeys}), textarea, select, audio, video, [contenteditable]:not([contenteditable="false"])`;

const elementsWithPageKeys = 'input[type="range" i], select';

const rolesWithArrowKeys =
  '[role="grid"], [role="listbox"], [role="menu"], [role="menubar"], [role="radiogroup"], [role="slider"], [role="spinbutton"], [role="tablist"], [role="toolbar"], [role="tree"]';

const widgetsWithArrowKeys = `${elementsWithArrowKeys}, ${rolesWithArrowKeys}`;

type Way = "forward" | "back";

const scrollKeys = {
  horizontal: { ArrowRight: "forward", ArrowLeft: "back" },
  vertical: {
    ArrowDown: "forward",
    PageDown: "forward",
    End: "forward",
    ArrowUp: "back",
    PageUp: "back",
    Home: "back",
  },
} as const satisfies Record<CarouselOrientation, Readonly<Record<string, Way>>>;

export function widgetWithArrowKeys(target: Element, within: Element): Element | undefined {
  const widget = target.closest(widgetsWithArrowKeys);
  return widget !== null && within.contains(widget) ? widget : undefined;
}

function hasRoomToScroll(box: Element, way: Way, orientation: CarouselOrientation): boolean {
  const { direction, overflowX, overflowY } = getComputedStyle(box);
  const isVertical = orientation === "vertical";
  if (!/auto|scroll/.test(isVertical ? overflowY : overflowX)) return false;
  const room = isVertical ? box.scrollHeight - box.clientHeight : box.scrollWidth - box.clientWidth;
  const start = !isVertical && direction === "rtl" ? -room : 0;
  const passed = (isVertical ? box.scrollTop : box.scrollLeft) - start;
  return way === "forward" ? passed < room - 1 : passed > 1;
}

const isInputOrTextArea = (element: Element): element is HTMLInputElement | HTMLTextAreaElement =>
  element.localName === "input" || element.localName === "textarea";

function caretCannotMove(field: Element, way: Way): boolean {
  if (!isInputOrTextArea(field) || field.selectionStart !== field.selectionEnd) return false;
  const goesToTheEnd = (way === "forward") === (getComputedStyle(field).direction === "ltr");
  return field.selectionStart === (goesToTheEnd ? field.value.length : 0);
}

function boxesUpTo(viewport: Element, from: Element | null): Element[] {
  return from === null || from === viewport
    ? []
    : [from, ...boxesUpTo(viewport, from.parentElement)];
}

export function scrollsTheSlides(
  key: string,
  from: Element,
  viewport: Element,
  orientation: CarouselOrientation,
): boolean {
  const way = valueAt<Way>(scrollKeys[orientation], key);
  if (way === undefined || !viewport.contains(from)) return false;
  if (from.closest(key.startsWith("Page") ? elementsWithPageKeys : elementsWithArrowKeys)) {
    return orientation === "horizontal" && caretCannotMove(from, way);
  }
  return !boxesUpTo(viewport, from).some((box) => hasRoomToScroll(box, way, orientation));
}
