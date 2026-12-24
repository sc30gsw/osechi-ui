export type Extent = { readonly before: number; readonly after: number };

export type ScrollEdges = { readonly start: boolean; readonly end: boolean };

export type AxisPair<Value> = { readonly x: Value; readonly y: Value };

type Scrolled = Pick<
  HTMLElement,
  "scrollTop" | "scrollHeight" | "clientHeight" | "scrollLeft" | "scrollWidth" | "clientWidth"
>;

const roundingTolerance = 1;
const fadeTolerance = 0.8;

export function extentsOf(viewport: Scrolled, rightToLeft: boolean): AxisPair<Extent> {
  const across = viewport.scrollWidth - viewport.clientWidth;
  const left = rightToLeft ? across + viewport.scrollLeft : viewport.scrollLeft;
  const top = viewport.scrollTop;
  return {
    x: { before: left, after: across - left },
    y: { before: top, after: viewport.scrollHeight - viewport.clientHeight - top },
  };
}

export function unscrolled(rightToLeft: boolean): AxisPair<ScrollEdges> {
  return {
    x: { start: !rightToLeft, end: rightToLeft },
    y: { start: true, end: false },
  };
}

export function edgesAt({ before, after }: Extent): ScrollEdges {
  return { start: before < roundingTolerance, end: after <= roundingTolerance };
}

export function edgesReached(last: ScrollEdges, now: ScrollEdges): ScrollEdges {
  return { start: now.start && !last.start, end: now.end && !last.end };
}

export function edgesStillHeld(last: ScrollEdges, now: ScrollEdges): ScrollEdges {
  return { start: last.start && now.start, end: last.end && now.end };
}

export function edgesHiding({ before, after }: Extent): ScrollEdges {
  return { start: before > fadeTolerance, end: after > fadeTolerance };
}

export function tellsOverflow(told: boolean, overflows: boolean): boolean {
  return overflows !== told;
}
