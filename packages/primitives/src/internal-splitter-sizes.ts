import type { JSX } from "@solidjs/web";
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

export function collapsedPanes(panels: readonly SplitterPanel[], sizes: SplitterSizes): boolean[] {
  return sizes.map((size, index) => panels[index]?.collapsible === true && isCollapsed(size));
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

function resolvedPanel(
  panel: SplitterPanel,
  defaultSize: number,
  ruler: Ruler | undefined,
): SplitterResolvedPanel {
  return {
    defaultSize,
    min: resolvedSize(panel.min ?? 0, ruler),
    max: resolvedSize(panel.max ?? "100%", ruler),
    collapsible: panel.collapsible ?? false,
    collapseThreshold: resolvedSize(panel.collapseThreshold ?? panel.min ?? 0, ruler),
  };
}

export function totalOf(sizes: readonly number[]): number {
  return sizes.reduce((total, size) => total + size, 0);
}

function fixedTotal(sizes: SplitterSizes, ruler: Ruler): number {
  return totalOf(sizes.filter(isFixed).map((size) => resolvedSize(size, ruler)));
}

function shrinkToFit(sizes: SplitterSizes, ruler: Ruler): number {
  const fixed = fixedTotal(sizes, ruler);
  return fixed > ruler.container ? ruler.container / fixed : 1;
}

export function shownSizes(sizes: SplitterSizes, ruler: Ruler | undefined): number[] {
  if (ruler === undefined) return sizes.map(magnitude);
  const shrink = shrinkToFit(sizes, ruler);
  const left = Math.max(0, ruler.container - fixedTotal(sizes, ruler));
  const weight = totalOf(sizes.filter((size) => !isFixed(size)).map(magnitude));
  return sizes.map((size) => {
    if (isFixed(size)) return resolvedSize(size, ruler) * shrink;
    return weight > 0 ? (magnitude(size) / weight) * left : 0;
  });
}

export type ShownPanes = {
  readonly sizes: readonly number[];
  readonly panels: readonly SplitterResolvedPanel[];
  readonly collapsed: readonly boolean[];
};

export function shownPanes(
  sizes: SplitterSizes,
  panels: readonly SplitterPanel[],
  ruler: Ruler | undefined,
): ShownPanes {
  const defaults = shownSizes(
    panels.map(({ defaultSize }) => defaultSize),
    ruler,
  );
  return {
    sizes: shownSizes(sizes, ruler),
    panels: panels.map((panel, index) => resolvedPanel(panel, defaults[index], ruler)),
    collapsed: collapsedPanes(panels, sizes),
  };
}

type Scale = { readonly shrink: number; readonly whole: number };

function wholeOfWeights(flexible: number, container: number): number {
  return flexible > 0 ? Math.min(container, flexible * 100) : container;
}

function asPercent(declared: SplitterPaneSize, percent: number): SplitterPaneSize {
  return typeof declared === "number" ? percent : `${percent}%`;
}

function inUnitOf(
  declared: SplitterPaneSize,
  shown: number,
  ruler: Ruler,
  scale: Scale,
): SplitterPaneSize {
  if (isFixed(declared)) {
    const pixels = shown / scale.shrink;
    return String(declared).endsWith("rem") ? `${pixels / ruler.rem}rem` : `${pixels}px`;
  }
  return asPercent(declared, (shown / scale.whole) * 100);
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
      hasChanged(size, index) ? asPercent(sizes[index], size) : sizes[index],
    );
  }
  const isFlexible = (index: number) => !isFixed(sizes[index]);
  const flexible = totalOf(next.filter((size, index) => isFlexible(index) && size > sizeTolerance));
  const shrink = shrinkToFit(sizes, ruler);
  const fitsNow = shrink < 1 && totalOf(next) - flexible < ruler.container - sizeTolerance;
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

function flexOf(size: SplitterPaneSize, inPixels: boolean): JSX.CSSProperties {
  if (!inPixels) return { "flex-basis": `${magnitude(size)}%` };
  return isFixed(size)
    ? { "flex-grow": 0, "flex-shrink": 1, "flex-basis": String(size) }
    : { "flex-grow": magnitude(size), "flex-shrink": 1, "flex-basis": "0" };
}

export function paneStyle(size: SplitterPaneSize, inPixels: boolean): JSX.CSSProperties {
  return { "min-width": "0", "min-height": "0", ...flexOf(size, inPixels) };
}

export type PanesResize = {
  readonly from: SplitterSizes;
  readonly current: SplitterSizes;
  readonly panels: readonly SplitterPanel[];
  readonly handle: number;
  readonly ruler: Ruler | undefined;
};

export type HandleEnd = "first" | "last";

type SplitterKey =
  | { readonly kind: "resize"; readonly delta: number }
  | { readonly kind: "end"; readonly end: HandleEnd }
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

function farEnoughToOpen(panes: ShownPanes, handle: number, delta: number): number {
  const opened = handle + (delta > 0 ? 0 : 1);
  if (!panes.collapsed[opened]) return delta;
  return Math.sign(delta) * Math.max(Math.abs(delta), panes.panels[opened].collapseThreshold);
}

function toggledByEnter(panes: ShownPanes, handle: number): SplitterKey | undefined {
  const isSmaller = panes.sizes[handle] <= panes.sizes[handle + 1];
  if (panes.panels[handle + 1].collapsible && !(panes.panels[handle].collapsible && isSmaller)) {
    return { kind: "toggle", index: handle + 1 };
  }
  return panes.panels[handle].collapsible ? { kind: "toggle", index: handle } : undefined;
}

export function keyOnHandle(settings: KeySettings, resize: PanesResize): SplitterKey | undefined {
  const panes = shownPanes(resize.from, resize.panels, resize.ruler);
  const arrow = arrowDelta(settings);
  if (arrow !== undefined) {
    return { kind: "resize", delta: farEnoughToOpen(panes, resize.handle, arrow) };
  }
  if (settings.key === "Enter") return toggledByEnter(panes, resize.handle);
  if (settings.key === "Home") return { kind: "end", end: "first" };
  return settings.key === "End" ? { kind: "end", end: "last" } : undefined;
}
