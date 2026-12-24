import { isRTL } from "#/src/headless.ts";
import type { ScrollAreaPosition } from "#/src/scroll-area-props.ts";
import type { AxisPair, Extent, ScrollEdges } from "#/src/scroll-area-states.ts";

const fadeTolerance = 0.8;

export function unscrolled(rightToLeft: boolean): AxisPair<ScrollEdges> {
  return {
    x: { start: !rightToLeft, end: rightToLeft },
    y: { start: true, end: false },
  };
}

export function edgesHiding({ before, after }: Extent): ScrollEdges {
  return { start: before > fadeTolerance, end: after > fadeTolerance };
}

export function extentsOf(viewport: HTMLElement): AxisPair<Extent> {
  const across = viewport.scrollWidth - viewport.clientWidth;
  const left = isRTL(viewport) ? across + viewport.scrollLeft : viewport.scrollLeft;
  const top = viewport.scrollTop;
  return {
    x: { before: left, after: across - left },
    y: { before: top, after: viewport.scrollHeight - viewport.clientHeight - top },
  };
}

export function edgesUnscrolled(viewport: HTMLElement): AxisPair<ScrollEdges> {
  return unscrolled(isRTL(viewport));
}

export function positionOf(viewport: HTMLElement): ScrollAreaPosition {
  return { x: viewport.scrollLeft, y: viewport.scrollTop };
}
