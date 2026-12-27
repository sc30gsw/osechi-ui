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

function isSameSize(one: IndicatorPlace, other: IndicatorPlace): boolean {
  return one.width === other.width && one.height === other.height;
}

function isSamePlace(one: IndicatorPlace, other: IndicatorPlace): boolean {
  return one.top === other.top && one.left === other.left && isSameSize(one, other);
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
  const slides = cause === "target" || (cause === "order" && isSameSize(last.place, place));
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
