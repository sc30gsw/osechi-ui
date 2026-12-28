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
  const beginsAtEnd = isRTL(viewport);
  const across = viewport.scrollWidth - viewport.clientWidth;
  const left = beginsAtEnd ? across + viewport.scrollLeft : viewport.scrollLeft;
  const top = viewport.scrollTop;
  return {
    x: { before: left, after: across - left, beginsAtEnd },
    y: {
      before: top,
      after: viewport.scrollHeight - viewport.clientHeight - top,
      beginsAtEnd: false,
    },
  };
}

export function atRest({ before, after, beginsAtEnd }: Extent): Extent {
  const across = before + after;
  return beginsAtEnd
    ? { before: across, after: 0, beginsAtEnd }
    : { before: 0, after: across, beginsAtEnd };
}

export function positionOf(viewport: HTMLElement): ScrollAreaPosition {
  return { x: viewport.scrollLeft, y: viewport.scrollTop };
}
