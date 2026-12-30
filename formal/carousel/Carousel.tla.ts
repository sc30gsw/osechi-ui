import { TLA } from "tla";
import {
  answerToKey,
  type CarouselMove,
  type CarouselStep,
  landingOf,
} from "#/packages/carousel/src/internal-carousel-states.ts";

type Slide = 0 | 1 | 2;
type Key = "ArrowRight" | "ArrowLeft" | "ArrowDown" | "ArrowUp" | "Home" | "End";

let loop!: boolean;
let vertical!: boolean;
let keys!: boolean;
let count: 0 | 1 | 2 | 3 = 3;
let index: Slide = 0;
let focus: "elsewhere" | "control" | "slide" | "indicator" = "elsewhere";
let at: Slide = 0;
let announced: "none" | CarouselStep = "none";
let changed = false;

const around = (place: number, by: 1 | -1) => (place + by + count) % count;

const stepped = (by: 1 | -1) => {
  if (count === 0) return index;
  const next = index + by;
  if (next >= 0 && next < count) return next;
  return loop ? around(index, by) : index;
};

const shows = (place: number) => {
  changed = count > 0 && place !== index;
  index = place as Slide;
};

const move = (to: CarouselMove, wanted: number, rule: string) => {
  const place = landingOf(to, { index, count, loop });
  if (place !== wanted) throw new Error(rule);
  shows(place);
};

const rest = (where: typeof focus, place: number) => {
  focus = where;
  at = place as Slide;
};

const beQuiet = () => {
  announced = "none";
  changed = false;
};

const press = (by: CarouselStep) => {
  move(by, stepped(by === "next" ? 1 : -1), "aStepShowsTheNextSlideAndOnlyALoopGoesRound");
  rest("control", 0);
  announced = by;
};

export const pressNext = () => press("next");

export const pressPrevious = () => press("previous");

export const pressIndicator = (place: Slide) => {
  if (place >= count) return;
  beQuiet();
  move({ to: place }, place, "anIndicatorShowsItsSlide");
};

const call = (by: CarouselStep) => {
  beQuiet();
  move(by, stepped(by === "next" ? 1 : -1), "aStepShowsTheNextSlideAndOnlyALoopGoesRound");
};

export const callNext = () => call("next");

export const callPrevious = () => call("previous");

const focusOn = (where: "slide" | "indicator") => {
  if (count === 0) return;
  beQuiet();
  rest(where, index);
};

export const focusSlide = () => focusOn("slide");

export const focusIndicator = () => focusOn("indicator");

const wantedOnAnIndicator = (key: Key): number | undefined => {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (key === (vertical ? "ArrowDown" : "ArrowRight")) return around(at, 1);
  return key === (vertical ? "ArrowUp" : "ArrowLeft") ? around(at, -1) : undefined;
};

const wantedElsewhere = (key: Key) => {
  if (!keys || count === 0) return index;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  if (key === "ArrowRight") return stepped(1);
  return key === "ArrowLeft" ? stepped(-1) : index;
};

const wantedCall = (key: Key) => {
  if (!keys) return "none";
  if (key === "ArrowRight") return "next";
  return key === "ArrowLeft" ? "previous" : "none";
};

const demand = (holds: boolean, rule: string) => {
  if (!holds) throw new Error(rule);
};

export const key = (pressed: Key) => {
  if (focus === "elsewhere") return;
  const ofIndicator = focus === "indicator" ? wantedOnAnIndicator(pressed) : undefined;
  const wanted = ofIndicator ?? wantedElsewhere(pressed);
  const before = index;
  const answer = answerToKey(pressed, {
    orientation: vertical ? "vertical" : "horizontal",
    count,
    indicator: focus === "indicator" ? at : undefined,
    withKeyboardEvents: keys,
  });
  beQuiet();
  if (answer !== undefined) {
    if (answer.announces !== undefined) announced = answer.announces;
    move(answer.move, wanted, "aKeyShowsTheSlideItNames");
    demand(answer.focusesIndicator === (ofIndicator !== undefined), "focusOnAnIndicatorFollowsIt");
    if (answer.focusesIndicator) rest("indicator", index);
    else if (focus === "slide" && index !== before) rest("slide", index);
  }
  demand(index === wanted, "aKeyShowsTheSlideItNames");
  demand(announced === wantedCall(pressed), "onlyAHorizontalArrowIsAnnounced");
};

export const give = (slides: 0 | 1 | 2 | 3) => {
  if (slides === count) return;
  beQuiet();
  const place = slides > 0 && index >= slides ? slides - 1 : index;
  shows(place);
  count = slides;
  if ((focus === "slide" || focus === "indicator") && at >= slides) rest("elsewhere", 0);
};

export const theShownSlideIsOneOfTheSlides = () => index >= 0 && index < (count === 0 ? 3 : count);

export const focusRestsOnWhatIsThere = () =>
  focus === "elsewhere" || focus === "control" || at < count;

type Before = { index: Slide; count: number };

export const aChangeIsToldOnce = TLA.always(
  (before: Before) => before.count === 0 || changed === (index !== before.index),
);

export const withNoSlidesNothingMoves = TLA.always(
  (before: Before) => before.count > 0 || count > 0 || index === before.index,
);
