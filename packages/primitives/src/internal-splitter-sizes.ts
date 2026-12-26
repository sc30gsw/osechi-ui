import type { SplitterPanel, SplitterPaneSize, SplitterResolvedPanel } from "#/src/types.ts";

export type SplitterSizes = readonly SplitterPaneSize[];

export type Ruler = { readonly container: number; readonly rem: number };

export const sizeTolerance = 1e-6;

export function isFixed(size: SplitterPaneSize | undefined): boolean {
  return typeof size === "string" && !size.endsWith("%");
}

function magnitude(size: SplitterPaneSize): number {
  return typeof size === "number" ? size : Number.parseFloat(size);
}

export function isCollapsed(size: SplitterPaneSize): boolean {
  return magnitude(size) === 0;
}

export function usesPixels(
  panels: readonly SplitterPanel[],
  others: readonly (SplitterPaneSize | undefined)[],
): boolean {
  return (
    others.some(isFixed) ||
    panels.some((panel) =>
      [panel.defaultSize, panel.min, panel.max, panel.collapseThreshold].some(isFixed),
    )
  );
}

export function resolvedSize(size: SplitterPaneSize, ruler: Ruler | undefined): number {
  const value = magnitude(size);
  if (ruler === undefined) return value;
  if (!isFixed(size)) return (value / 100) * ruler.container;
  return String(size).endsWith("rem") ? value * ruler.rem : value;
}

export function resolvedPanel(
  panel: SplitterPanel,
  ruler: Ruler | undefined,
): SplitterResolvedPanel {
  return {
    defaultSize: resolvedSize(panel.defaultSize, ruler),
    min: resolvedSize(panel.min ?? 0, ruler),
    max: resolvedSize(panel.max ?? "100%", ruler),
    collapsible: panel.collapsible ?? false,
    collapseThreshold: resolvedSize(panel.collapseThreshold ?? panel.min ?? 0, ruler),
  };
}

function totalOf(sizes: SplitterSizes, sizeOf: (size: SplitterPaneSize) => number): number {
  return sizes.reduce<number>((total, size) => total + sizeOf(size), 0);
}

function fixedTotal(sizes: SplitterSizes, ruler: Ruler): number {
  return totalOf(sizes.filter(isFixed), (size) => resolvedSize(size, ruler));
}

export function shrinkToFit(sizes: SplitterSizes, ruler: Ruler): number {
  const fixed = fixedTotal(sizes, ruler);
  return fixed > ruler.container ? ruler.container / fixed : 1;
}

export function shownSizes(sizes: SplitterSizes, ruler: Ruler | undefined): number[] {
  if (ruler === undefined) return sizes.map(magnitude);
  const shrink = shrinkToFit(sizes, ruler);
  const left = Math.max(0, ruler.container - fixedTotal(sizes, ruler));
  const weight = totalOf(
    sizes.filter((size) => !isFixed(size)),
    magnitude,
  );
  return sizes.map((size) => {
    if (isFixed(size)) return resolvedSize(size, ruler) * shrink;
    return weight > 0 ? (magnitude(size) / weight) * left : 0;
  });
}

type Scale = { readonly shrink: number; readonly whole: number };

function wholeOfWeights(flexible: number, container: number): number {
  return flexible > 0 ? Math.min(container, flexible * 100) : container;
}

function inUnitOf(
  declared: SplitterPaneSize,
  shown: number,
  ruler: Ruler | undefined,
  { shrink, whole }: Scale = { shrink: 1, whole: ruler?.container ?? 100 },
): SplitterPaneSize {
  if (isFixed(declared) && ruler !== undefined) {
    const pixels = shown / shrink;
    return String(declared).endsWith("rem") ? `${pixels / ruler.rem}rem` : `${pixels}px`;
  }
  const percent = ruler === undefined ? shown : (shown / whole) * 100;
  return typeof declared === "number" ? percent : `${percent}%`;
}

export function declaredSizes(
  next: readonly number[],
  shown: readonly number[],
  sizes: SplitterSizes,
  ruler: Ruler | undefined,
): SplitterSizes {
  const hasChanged = (size: number, index: number) => Math.abs(size - shown[index]) > sizeTolerance;
  if (ruler === undefined) {
    return next.map((size, index) =>
      hasChanged(size, index) ? inUnitOf(sizes[index], size, ruler) : sizes[index],
    );
  }
  const isFlexible = (index: number) => !isFixed(sizes[index]);
  const total = (kept: readonly number[]) => kept.reduce((sum, size) => sum + size, 0);
  const flexible = total(next.filter((size, index) => isFlexible(index) && size > sizeTolerance));
  const shrink = shrinkToFit(sizes, ruler);
  const fitsNow = shrink < 1 && total(next) - flexible < ruler.container - sizeTolerance;
  const weightsChange = next.some((size, index) => isFlexible(index) && hasChanged(size, index));
  const scale = {
    shrink: fitsNow ? 1 : shrink,
    whole: wholeOfWeights(flexible, ruler.container),
  };
  return next.map((size, index) => {
    const isWritten = isFlexible(index) ? weightsChange : hasChanged(size, index);
    if (!fitsNow && !isWritten) return sizes[index];
    if (isFlexible(index) && size <= sizeTolerance) return zeroIn(sizes[index]);
    return inUnitOf(sizes[index], size, ruler, scale);
  });
}

export function zeroIn(size: SplitterPaneSize): SplitterPaneSize {
  if (typeof size === "number") return 0;
  if (size.endsWith("%")) return "0%";
  return size.endsWith("rem") ? "0rem" : "0px";
}

export type PanesResize = {
  readonly from: SplitterSizes;
  readonly current: SplitterSizes;
  readonly panels: readonly SplitterPanel[];
  readonly handle: number;
  readonly ruler: Ruler | undefined;
};

function defaultShare(before: number, after: number): number {
  return before + after === 0 ? 1 / 2 : before / (before + after);
}

export function deltaToDefault(resize: PanesResize): number {
  const shown = shownSizes(resize.from, resize.ruler);
  const defaults = resize.panels.map((panel) => resolvedSize(panel.defaultSize, resize.ruler));
  const share = defaultShare(defaults[resize.handle], defaults[resize.handle + 1]);
  return (shown[resize.handle] + shown[resize.handle + 1]) * share - shown[resize.handle];
}

type SplitterKey =
  | { readonly kind: "resize"; readonly delta: number }
  | { readonly kind: "toggle"; readonly index: number };

export type KeySettings = {
  readonly key: string;
  readonly step: number;
  readonly horizontal: boolean;
  readonly rtl: boolean;
};

function arrowDelta(settings: KeySettings): number | undefined {
  if (!settings.horizontal) {
    if (settings.key === "ArrowDown") return settings.step;
    return settings.key === "ArrowUp" ? -settings.step : undefined;
  }
  if (settings.key === (settings.rtl ? "ArrowLeft" : "ArrowRight")) return settings.step;
  return settings.key === (settings.rtl ? "ArrowRight" : "ArrowLeft") ? -settings.step : undefined;
}

function toggledByEnter(resize: PanesResize, shown: readonly number[]): SplitterKey | undefined {
  const beforeCollapses = resize.panels[resize.handle].collapsible === true;
  const isSmaller = shown[resize.handle] <= shown[resize.handle + 1];
  if (resize.panels[resize.handle + 1].collapsible === true && !(beforeCollapses && isSmaller)) {
    return { kind: "toggle", index: resize.handle + 1 };
  }
  return beforeCollapses ? { kind: "toggle", index: resize.handle } : undefined;
}

export function keyOnHandle(settings: KeySettings, resize: PanesResize): SplitterKey | undefined {
  const arrow = arrowDelta(settings);
  if (arrow !== undefined) return { kind: "resize", delta: arrow };
  const shown = shownSizes(resize.from, resize.ruler);
  if (settings.key === "Enter") return toggledByEnter(resize, shown);
  const before = resolvedPanel(resize.panels[resize.handle], resize.ruler);
  if (settings.key === "Home") return { kind: "resize", delta: before.min - shown[resize.handle] };
  if (settings.key === "End") return { kind: "resize", delta: before.max - shown[resize.handle] };
  return undefined;
}
