import type { CarouselOrientation } from "#/src/internal-carousel-states.ts";

const rolesWithArrowKeys = [
  "grid",
  "listbox",
  "menu",
  "menubar",
  "radiogroup",
  "slider",
  "spinbutton",
  "tablist",
  "toolbar",
  "tree",
];

const inputsWithoutArrowKeys = ["button", "checkbox", "color", "file", "image", "reset", "submit"];

const typed = (type: string) => `[type="${type}" i]`;

const elementsWithArrowKeys = [
  `input:not(${inputsWithoutArrowKeys.map(typed).join()})`,
  "textarea",
  "select",
  "audio",
  "video",
  '[contenteditable]:not([contenteditable="false"])',
].join();

const elementsWithPageKeys = `input${typed("range")}, select`;

const widgetsWithArrowKeys = [
  elementsWithArrowKeys,
  ...rolesWithArrowKeys.map((role) => `[role="${role}"]`),
].join();

const scrollKeys: Record<
  CarouselOrientation,
  Readonly<Partial<Record<string, "forward" | "back">>>
> = {
  horizontal: { ArrowRight: "forward", ArrowLeft: "back" },
  vertical: {
    ArrowDown: "forward",
    PageDown: "forward",
    End: "forward",
    ArrowUp: "back",
    PageUp: "back",
    Home: "back",
  },
};

export function widgetWithArrowKeys(target: Element, within: Element): Element | undefined {
  const widget = target.closest(widgetsWithArrowKeys);
  return widget !== null && within.contains(widget) ? widget : undefined;
}

function hasRoomToScroll(
  box: Element,
  way: "forward" | "back",
  orientation: CarouselOrientation,
): boolean {
  const { direction, overflowX, overflowY } = getComputedStyle(box);
  const isVertical = orientation === "vertical";
  if (!/auto|scroll/.test(isVertical ? overflowY : overflowX)) return false;
  const room = isVertical ? box.scrollHeight - box.clientHeight : box.scrollWidth - box.clientWidth;
  const place = isVertical ? box.scrollTop : box.scrollLeft + (direction === "rtl" ? room : 0);
  return way === "forward" ? place < room - 1 : place > 1;
}

export function scrollsTheSlides(
  key: string,
  from: Element,
  viewport: Element,
  orientation: CarouselOrientation,
): boolean {
  const table = scrollKeys[orientation];
  const way = Object.hasOwn(table, key) ? table[key] : undefined;
  if (way === undefined || !viewport.contains(from)) return false;
  if (from.closest(key.startsWith("Page") ? elementsWithPageKeys : elementsWithArrowKeys)) {
    return false;
  }
  for (let box = from; box !== viewport && box.parentElement !== null; box = box.parentElement) {
    if (hasRoomToScroll(box, way, orientation)) return false;
  }
  return true;
}
