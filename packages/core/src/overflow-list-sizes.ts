import type { FitSizes } from "#/src/overflow-list-fit.ts";

const pixels = (value: string) => Number.parseFloat(value) || 0;

type Styled = Element & ElementCSSInlineStyle;

function isAuto(element: Styled, property: "margin-left" | "margin-right"): boolean {
  const written =
    "computedStyleMap" in element
      ? element.computedStyleMap().get(property)?.toString()
      : (element as Styled).style.getPropertyValue(property);
  return written === "auto";
}

function outerWidthOf(element: Styled): number {
  const { marginLeft, marginRight } = getComputedStyle(element);
  return (
    element.getBoundingClientRect().width +
    (isAuto(element, "margin-left") ? 0 : pixels(marginLeft)) +
    (isAuto(element, "margin-right") ? 0 : pixels(marginRight))
  );
}

function takesSpace(element: Element): element is Styled {
  if (!("style" in element)) return false;
  const { display, position } = getComputedStyle(element);
  return display !== "none" && position !== "absolute" && position !== "fixed";
}

const spacedIn = (parent: Element) => [...parent.children].filter(takesSpace);

function withoutGrowing<T>(elements: readonly Styled[], read: () => T): T {
  const before = elements.map(({ style }) => ({
    grow: style.getPropertyValue("flex-grow"),
    priority: style.getPropertyPriority("flex-grow"),
  }));
  for (const { style } of elements) style.setProperty("flex-grow", "0", "important");
  const result = read();
  for (const [index, { style }] of elements.entries()) {
    style.setProperty("flex-grow", before[index]?.grow ?? "", before[index]?.priority);
  }
  return result;
}

export function readSizes(root: HTMLElement, overflow: HTMLElement | undefined): FitSizes {
  const items = spacedIn(root).filter((element) => element !== overflow);
  const [indicator] = overflow?.style.display === "contents" ? spacedIn(overflow) : [overflow];
  return withoutGrowing(indicator === undefined ? items : [...items, indicator], () => {
    const style = getComputedStyle(root);
    const around =
      pixels(style.paddingLeft) +
      pixels(style.paddingRight) +
      pixels(style.borderLeftWidth) +
      pixels(style.borderRightWidth);
    return {
      available: root.getBoundingClientRect().width - around,
      gap: pixels(style.columnGap),
      items: items.map(outerWidthOf),
      overflow: indicator === undefined ? undefined : outerWidthOf(indicator),
    };
  });
}
