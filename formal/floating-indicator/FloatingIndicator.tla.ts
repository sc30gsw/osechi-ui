import { TLA } from "tla";
import {
  callAfter,
  indicatorAfter,
  settledBy,
  stillAt,
} from "#/packages/core/src/floating-indicator-states.ts";
import type {
  IndicatorCause,
  IndicatorPlace,
  IndicatorState,
} from "#/packages/core/src/floating-indicator-states.ts";

type Target = "one" | "two";
type Spot = "left" | "beside" | "right" | "wide";
type Box = Spot | "gone";

const spots: Spot[] = ["left", "beside", "right", "wide"];
const placeOf: { [spot in Box]: IndicatorPlace | undefined } = {
  gone: undefined,
  left: { top: 0, left: 0, width: 80, height: 40 },
  beside: { top: 0, left: 0.5, width: 80, height: 40 },
  right: { top: 0, left: 80, width: 80, height: 40 },
  wide: { top: 0, left: 80, width: 120, height: 40 },
};

let target!: Target | "none";
let boxOfOne!: Box;
let boxOfTwo!: Box;
let hidden!: boolean;
let place!: Box;

const boxOf = (one: Target | "none"): Box => {
  if (one === "none") return "gone";
  return one === "one" ? boxOfOne : boxOfTwo;
};

let sliding = false;
let currentWaits = false;
let staleWaits = false;
let heard: "nothing" | "start" | "end" = "nothing";

if (place !== boxOf(target)) process.exit();

const isLargeAt = (box: Box) => box === "wide";
const isNear = (one: Box, other: Box) =>
  one === other || (one === "left" && other === "beside") || (one === "beside" && other === "left");

const held = (): IndicatorState =>
  sliding ? { place: placeOf[place], sliding: true } : stillAt(placeOf[place]);

const show = (last: IndicatorState, now: IndicatorState) => {
  heard = callAfter(last, now) ?? heard;
  place = spots.find((spot) => placeOf[spot] === now.place) ?? "gone";
  sliding = now.sliding;
};

const look = (cause: IndicatorCause) => {
  const last = held();
  const now = indicatorAfter(last, cause, placeOf[boxOf(target)], hidden);
  if (now === last) return;
  show(last, now);
  staleWaits = staleWaits || currentWaits;
  currentWaits = now.sliding;
};

const endOf = (isUnderWay: boolean) => {
  const last = held();
  const settled = settledBy(last, isUnderWay ? last : { ...last });
  show(last, indicatorAfter(settled, "box", placeOf[boxOf(target)], hidden));
};

const changeBox = (one: Target, box: Box, cause: IndicatorCause) => {
  const before = { place, sliding };
  if (one === "one") boxOfOne = box;
  else boxOfTwo = box;
  if (one === target) look(cause);
  const goesOn = sliding && place === before.place;
  if (before.sliding && isNear(before.place, boxOf(target)) && !goesOn) {
    throw new Error("aReadingErrorEndsNoSlide");
  }
};

export const aim = (next: Target | "none") => {
  if (next === target) return;
  const wasDrawn = place !== "gone";
  target = next;
  look("target");
  const isSlidTo = sliding && heard === "start";
  if (wasDrawn && place !== "gone" && !hidden && !isSlidTo) {
    throw new Error("aNewTargetIsSlidTo");
  }
};

export const resize = (one: Target, box: Box) => {
  if (box === boxOf(one)) return;
  const before = place;
  changeBox(one, box, "box");
  if (place !== before && sliding) throw new Error("aResizeIsFollowedAtOnce");
};

export const reorder = (box: Box) => {
  if (target === "none" || box === boxOf(target)) return;
  const before = place;
  changeBox(target, box, "order");
  const hasOnlyMoved =
    before !== "gone" &&
    place !== "gone" &&
    !isNear(before, place) &&
    isLargeAt(before) === isLargeAt(place);
  if (hasOnlyMoved && !hidden && !sliding) throw new Error("aTargetThatOnlyMovedIsSlidTo");
};

export const finish = () => {
  if (!currentWaits) return;
  currentWaits = false;
  endOf(true);
  if (sliding || heard !== "end") throw new Error("theEndOfTheSlideUnderWayEndsIt");
};
TLA.fair(finish);

export const finishStale = () => {
  if (!staleWaits) return;
  const before = { sliding, heard };
  staleWaits = false;
  endOf(false);
  if (sliding !== before.sliding || heard !== before.heard) {
    throw new Error("aSlideLeftBehindNeverEnds");
  }
};

export const reveal = () => {
  if (!hidden) return;
  look("box");
  hidden = false;
};

export const itSitsOnItsTarget = () =>
  sliding ? isNear(place, boxOf(target)) : place === boxOf(target);

export const aSlideHasStartedAndNotEnded = () => !sliding || (heard === "start" && currentWaits);

export const itSlidesOrLies = () => [true, false].includes(sliding);

export const nothingHiddenSlides = () => !hidden || !sliding;

type Before = { target: string; place: Box; sliding: boolean; heard: string };

export const theFirstPlaceIsTakenAtOnce = TLA.always(
  (before: Before) => before.place !== "gone" || place === "gone" || !sliding,
);

export const aReadingErrorStartsNoSlide = TLA.always(
  (before: Before) =>
    before.sliding || target !== before.target || !isNear(before.place, place) || !sliding,
);

export const anotherSizeIsTakenAtOnce = TLA.always(
  (before: Before) =>
    target !== before.target ||
    before.place === "gone" ||
    place === "gone" ||
    isLargeAt(place) === isLargeAt(before.place) ||
    !sliding,
);

export const aSlideThatStopsOnATargetEnds = TLA.always(
  (before: Before) => !before.sliding || sliding || place === "gone" || heard === "end",
);

export const aTargetThatVanishesReportsNoEnd = TLA.always(
  (before: Before) => place !== "gone" || heard !== "end" || before.heard === "end",
);

export const anEndComesOnlyFromTheSlideUnderWay = TLA.always(
  (before: Before) => heard !== "end" || before.heard === "end" || (before.sliding && !sliding),
);

const nothingSlides = () => !sliding;

export const whatSlidesComesToRest = TLA.leadsTo(() => !nothingSlides(), nothingSlides);
