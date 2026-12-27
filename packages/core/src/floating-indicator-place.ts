import type { IndicatorPlace } from "#/src/floating-indicator-states.ts";

const shadowRootType = 11;

function hostOf(root: Node): Element | undefined {
  return root.nodeType === shadowRootType ? (root as Partial<ShadowRoot>).host : undefined;
}

function elementsUpFrom(element: Element): readonly Element[] {
  const around = element.assignedSlot ?? element.parentElement ?? hostOf(element.getRootNode());
  return around ? [element, ...elementsUpFrom(around)] : [element];
}

export function isAround(node: EventTarget | null, element: Element): boolean {
  return elementsUpFrom(element).some((each) => each === node);
}

export function rootsAround(element: Element): ReadonlySet<Node> {
  return new Set([
    ...elementsUpFrom(element).map((each) => each.getRootNode()),
    element.ownerDocument,
  ]);
}

function elementsBetween(target: Element, parent: Element): readonly Element[] {
  const up = elementsUpFrom(target);
  return up.includes(parent) ? up.slice(1, up.indexOf(parent)) : [];
}

export function clippingBetween(target: Element, parent: Element): readonly Element[] {
  return elementsBetween(target, parent).filter(
    (element) => getComputedStyle(element).overflow !== "visible",
  );
}

function isTransformed(element: Element): boolean {
  const { transform, translate, rotate, scale } = getComputedStyle(element);
  return [transform, translate, rotate, scale].some((value) => value !== "none");
}

function unrounded(rounded: number, ...lengths: readonly string[]): number {
  const exact = lengths.reduce((sum, length) => sum + Number.parseFloat(length), 0);
  return Math.abs(exact - rounded) < 1 ? exact : rounded;
}

function layoutSizeOf(element: HTMLElement): { readonly width: number; readonly height: number } {
  const style = getComputedStyle(element);
  const isWhole = style.boxSizing === "border-box";
  const across = [
    style.paddingLeft,
    style.paddingRight,
    style.borderLeftWidth,
    style.borderRightWidth,
  ];
  const down = [
    style.paddingTop,
    style.paddingBottom,
    style.borderTopWidth,
    style.borderBottomWidth,
  ];
  return {
    width: unrounded(element.offsetWidth, style.width, ...(isWhole ? [] : across)),
    height: unrounded(element.offsetHeight, style.height, ...(isWhole ? [] : down)),
  };
}

const toHundredth = (length: number) => Math.round(length * 100) / 100;

export function placeOver(target: HTMLElement, parent: HTMLElement): IndicatorPlace | undefined {
  if (target.getClientRects().length === 0) return undefined;
  const outer = parent.getBoundingClientRect();
  const layout = layoutSizeOf(parent);
  const across = layout.width === 0 ? 1 : outer.width / layout.width;
  const down = layout.height === 0 ? across : outer.height / layout.height;
  const isDrawnAsLaidOut = (element: Element) =>
    across > 0 && down > 0 && ![element, ...elementsBetween(element, parent)].some(isTransformed);

  const drawnBox = (element: HTMLElement): IndicatorPlace => {
    const { top, left, width, height } = element.getBoundingClientRect();
    return {
      top: (top - outer.top) / down,
      left: (left - outer.left) / across,
      width: width / across,
      height: height / down,
    };
  };
  const walkedBox = (element: HTMLElement, around: HTMLElement): IndicatorPlace => {
    const { top, left } = boxOf(around);
    const scrolled =
      getComputedStyle(element).position === "absolute"
        ? [around]
        : [around, ...elementsBetween(element, around)];
    return {
      top: scrolled.reduce(
        (sum, { scrollTop }) => sum - scrollTop,
        top + around.clientTop + element.offsetTop,
      ),
      left: scrolled.reduce(
        (sum, { scrollLeft }) => sum - scrollLeft,
        left + around.clientLeft + element.offsetLeft,
      ),
      width: element.offsetWidth,
      height: element.offsetHeight,
    };
  };
  const boxOf = (element: HTMLElement): IndicatorPlace => {
    if (element === parent) return { top: 0, left: 0, ...layout };
    const around = element.offsetParent;
    return around === null || isDrawnAsLaidOut(element)
      ? drawnBox(element)
      : walkedBox(element, around as HTMLElement);
  };

  const { top, left, width, height } = boxOf(target);
  const { borderTopWidth, borderLeftWidth } = getComputedStyle(parent);
  return {
    top: toHundredth(top - unrounded(parent.clientTop, borderTopWidth) + parent.scrollTop),
    left: toHundredth(left - unrounded(parent.clientLeft, borderLeftWidth) + parent.scrollLeft),
    width: toHundredth(width),
    height: toHundredth(height),
  };
}
