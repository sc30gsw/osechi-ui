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

const roundingError = 0.05;

function isSamePlace(one: IndicatorPlace, other: IndicatorPlace): boolean {
  const near = (here: number, there: number) => Math.abs(here - there) < roundingError;
  return (
    near(one.top, other.top) &&
    near(one.left, other.left) &&
    near(one.width, other.width) &&
    near(one.height, other.height)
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
  if (last.place === undefined || place === undefined) return stillAt(place);
  if (cause !== "target" && isSamePlace(last.place, place)) return last;
  return cause === "box" || hidden ? stillAt(place) : { place, sliding: true };
}

export function settledBy(now: IndicatorState, slide: IndicatorState): IndicatorState {
  return now === slide ? stillAt(now.place) : now;
}

export function callAfter(last: IndicatorState, now: IndicatorState): IndicatorCall | undefined {
  if (now === last) return undefined;
  if (now.sliding) return "start";
  return last.sliding && now.place !== undefined ? "end" : undefined;
}
