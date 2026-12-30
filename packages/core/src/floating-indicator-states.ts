export type IndicatorPlace = {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
};

export type IndicatorState = {
  readonly place: IndicatorPlace | undefined;
  readonly sliding: boolean;
};

export type IndicatorCause = "target" | "order" | "box";

export type IndicatorCall = "start" | "end";

const readingError = 0.99;

function isSameSize(one: IndicatorPlace, other: IndicatorPlace, error = 0): boolean {
  return Math.abs(one.width - other.width) <= error && Math.abs(one.height - other.height) <= error;
}

function isSamePlace(one: IndicatorPlace, other: IndicatorPlace, error = 0): boolean {
  return (
    Math.abs(one.top - other.top) <= error &&
    Math.abs(one.left - other.left) <= error &&
    isSameSize(one, other, error)
  );
}

export function stillAt(place: IndicatorPlace | undefined): IndicatorState {
  return { place, sliding: false };
}

export function indicatorAfter(
  last: IndicatorState,
  cause: IndicatorCause,
  place: IndicatorPlace | undefined,
  hidden: boolean,
): IndicatorState {
  if (last.place === undefined && place === undefined) return last;
  if (last.place === undefined || place === undefined) return stillAt(place);
  if (cause !== "target" && isSamePlace(last.place, place, last.sliding ? readingError : 0)) {
    return last;
  }
  const hasOnlyMoved =
    isSameSize(last.place, place, readingError) && !isSamePlace(last.place, place, readingError);
  const slides = cause === "target" || (cause === "order" && hasOnlyMoved);
  return slides && !hidden ? { place, sliding: true } : stillAt(place);
}

export function settledBy(now: IndicatorState, slide: IndicatorState): IndicatorState {
  return now === slide ? stillAt(now.place) : now;
}

export function callAfter(last: IndicatorState, now: IndicatorState): IndicatorCall | undefined {
  if (now === last) return undefined;
  if (now.sliding) return "start";
  return last.sliding && now.place !== undefined ? "end" : undefined;
}
