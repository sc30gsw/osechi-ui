import { TLA } from "tla";
import {
  directionOf,
  type Headroom,
  headroomAfterScroll,
  headroomAfterShift,
  headroomAt,
  headroomCalls,
  scrolledTo,
} from "#/packages/primitives/src/internal-scroll-decisions.ts";

type Position = 0 | 1 | 2 | 3 | 4;
type Steps = 0 | 1 | 2 | 3;
type Call = "onPin" | "onRelease" | "onFix";
type Called = [] | ["onPin"] | ["onRelease"] | ["onFix"] | ["onPin", "onFix"];
type Direction = "unknown" | "up" | "down";

let fixedAt!: 0 | 1;
let distance!: 0 | 2 | 3;
let y!: Position;
let settling = false;
let direction: Direction = "unknown";
let progress!: Steps;
let fixed!: boolean;
let pinned!: boolean;
let called!: Called;

const setupNow = () => ({ fixedAt, distance });

const full = () => (distance > 0 ? distance : 1);

const isInTheZone = (at: number) => at <= fixedAt;

const headerNow = (): Headroom => ({
  progress: progress / full(),
  fixed,
  pinnedByDirection: pinned,
});

const areTheSame = (calls: readonly Call[], expected: readonly Call[]) =>
  calls.length === expected.length && expected.every((call, at) => calls[at] === call);

const hasCalled = (name: Call) => (called as readonly Call[]).includes(name);

const startsShown = (): Headroom => {
  const shows = isInTheZone(y);
  return { progress: shows ? 1 : 0, fixed: shows, pinnedByDirection: shows };
};

const isTheStart = () => {
  const start = startsShown();
  return (
    progress === start.progress * full() &&
    fixed === start.fixed &&
    pinned === start.pinnedByDirection &&
    areTheSame(called, headroomCalls(start, undefined))
  );
};

if (!isTheStart()) process.exit();

const moveTo = (to: Position) => {
  const place = { y, state: headerNow(), settling };
  const header = scrolledTo(place, to, {
    step: (state, move) => headroomAfterScroll(state, move, setupNow()),
    shift: (state, at) => headroomAfterShift(state, at, setupNow()),
  });
  const turned = scrolledTo<Direction>({ y, state: direction, settling }, to, {
    step: (_state, move) => directionOf(move),
    shift: (state) => state,
  });
  return { before: place.state, header, turned };
};

export const scroll = (to: Position) => {
  if (to === y) return;
  const { before, header, turned } = moveTo(to);
  y = to;
  direction = turned.state;
  progress = Math.round(header.state.progress * full()) as Steps;
  fixed = header.state.fixed;
  pinned = header.state.pinnedByDirection;
  called = [...headroomCalls(header.state, before)] as Called;
};

export const scrollSideways = () => {
  const { before, header, turned } = moveTo(y);
  if (
    header.y !== y ||
    header.settling !== settling ||
    header.state !== before ||
    turned.state !== direction
  ) {
    throw new Error("aScrollWithNoMoveChangesNothing");
  }
  called = [];
};

export const resize = () => {
  settling = true;
  called = [];
};

export const settle = () => {
  if (!settling) return;
  settling = false;
  called = [];
};
TLA.fair(settle);

export const theFixedZoneShowsItFully = () => !isInTheZone(y) || (progress === full() && pinned);

export const theProgressStaysInRange = () => progress <= full();

export const fixedIsTheZone = () => fixed === isInTheZone(y);

type Before = {
  y: Position;
  settling: boolean;
  direction: Direction;
  progress: Steps;
  fixed: boolean;
  pinned: boolean;
};

export const aScrollRevealsOrHidesItByItsLength = TLA.always((before: Before) => {
  if (before.y === y || before.settling || isInTheZone(y)) return true;
  const scrolled = before.fixed ? y - fixedAt : y - before.y;
  const hidden = distance > 0 ? scrolled : Math.sign(scrolled);
  return progress === Math.min(Math.max(before.progress - hidden, 0), full());
});

export const aScrollTellsItsDirection = TLA.always(
  (before: Before) =>
    before.y === y || before.settling || direction === (y < before.y ? "up" : "down"),
);

export const aScrollUpPinsItAndAScrollDownReleasesIt = TLA.always(
  (before: Before) =>
    before.y === y || before.settling || isInTheZone(y) || pinned === y < before.y,
);

export const aSettlingResizeKeepsTheDirectionAndReleasesNothing = TLA.always(
  (before: Before) =>
    !before.settling || (direction === before.direction && !hasCalled("onRelease")),
);

export const aSettlingScrollOutsideTheZoneKeepsTheHeader = TLA.always(
  (before: Before) =>
    !before.settling ||
    isInTheZone(y) ||
    (progress === before.progress && pinned === before.pinned),
);

export const eachChangeIsToldOnceAndAFixLast = TLA.always((before: Before) =>
  areTheSame(called, [
    ...(!before.pinned && pinned ? (["onPin"] as const) : []),
    ...(before.pinned && !pinned ? (["onRelease"] as const) : []),
    ...(!before.fixed && fixed ? (["onFix"] as const) : []),
  ]),
);

const nothingSettles = () => !settling;

export const aResizeSettles = TLA.leadsTo(() => !nothingSettles(), nothingSettles);

export const aHeaderStartsShownInTheZoneAlone = () => {
  const [start, wanted] = [headroomAt(y, setupNow()), startsShown()];
  return (
    start.progress === wanted.progress &&
    start.fixed === wanted.fixed &&
    start.pinnedByDirection === wanted.pinnedByDirection
  );
};

export const aStartTellsAPinAndAFixInTheZoneAlone = () =>
  areTheSame(headroomCalls(startsShown(), undefined), isInTheZone(y) ? ["onPin", "onFix"] : []);
