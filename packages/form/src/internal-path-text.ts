export type PathSegments = readonly [string, ...string[]];

const unsafeSegment = "__proto__";

const longestList = 4_294_967_295;

export function splitPath(path: unknown): PathSegments | undefined {
  if (typeof path !== "string") return undefined;
  const [first = "", ...rest] = path.split(".");
  const segments: PathSegments = [first, ...rest];
  return segments.includes(unsafeSegment) ? undefined : segments;
}

export function joinPath(parent: string | undefined, key: string): string {
  return parent === undefined ? key : `${parent}.${key}`;
}

function isWholeUpTo(value: number, most: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= most;
}

export function isListLength(value: unknown): boolean {
  return typeof value === "number" && isWholeUpTo(value, longestList);
}

export function isListIndex(index: number): boolean {
  return isWholeUpTo(index, longestList - 1);
}

export function isIndexSegment(segment: string): boolean {
  const index = Number.parseInt(segment, 10);
  return isListIndex(index) && String(index) === segment;
}

export function isNestedUnder(key: string, path: string): boolean {
  return key.startsWith(`${path}.`);
}

export function isAtOrUnder(key: string, path: string): boolean {
  return key === path || isNestedUnder(key, path);
}
