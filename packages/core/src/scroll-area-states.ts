export type Extent = { readonly before: number; readonly after: number };

export type ScrollEdges = { readonly start: boolean; readonly end: boolean };

export type AxisPair<Value> = { readonly x: Value; readonly y: Value };

const roundingTolerance = 1;

export function edgesAt({ before, after }: Extent): ScrollEdges {
  return { start: before < roundingTolerance, end: after <= roundingTolerance };
}

export function edgesReached(last: ScrollEdges, now: ScrollEdges): ScrollEdges {
  return { start: now.start && !last.start, end: now.end && !last.end };
}

export function edgesStillHeld(last: ScrollEdges, now: ScrollEdges): ScrollEdges {
  return { start: last.start && now.start, end: last.end && now.end };
}

export function tellsOverflow(told: boolean, overflows: boolean): boolean {
  return overflows !== told;
}
