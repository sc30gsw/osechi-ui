export type Extent = {
  readonly before: number;
  readonly after: number;
  readonly beginsAtEnd: boolean;
};

export type ScrollEdges = { readonly start: boolean; readonly end: boolean };

export type AxisPair<Value> = { readonly x: Value; readonly y: Value };

const roundingTolerance = 1;

const isBackAt = (distance: number) => distance < roundingTolerance;
const isFarthestAt = (distance: number) => distance <= roundingTolerance;

export function edgesAt({ before, after, beginsAtEnd }: Extent): ScrollEdges {
  return beginsAtEnd
    ? { start: isFarthestAt(before), end: isBackAt(after) }
    : { start: isBackAt(before), end: isFarthestAt(after) };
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
