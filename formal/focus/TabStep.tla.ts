import { firstTaking, tabTargets } from "#/packages/primitives/src/internal-focus-decisions.ts";

type Stops = [] | [boolean] | [boolean, boolean] | [boolean, boolean, boolean];

let stops!: Stops;
let from!: 0 | 1 | 2 | 3;
let atStop!: boolean;
let backwards!: boolean;
let at = 0;
let pressed = false;

if (from > stops.length) process.exit();
if (atStop && (from === 0 || !stops[from - 1])) process.exit();

const takes = (stop: number) => stops[stop - 1];

const inOrder = () => [1, 2, 3].filter((stop) => stop <= stops.length);

export const press = () => {
  if (pressed) return;
  const place = atStop ? from : from + 0.5;
  const targets = tabTargets(backwards ? inOrder().toReversed() : inOrder(), place, (stop) =>
    backwards ? stop < place : stop > place,
  );
  at = firstTaking(targets, takes) ?? 0;
  pressed = true;
};

const others = () => inOrder().filter((stop) => takes(stop) && !(atStop && stop === from));

const isAhead = (stop: number) =>
  backwards ? stop < from || (!atStop && stop === from) : stop > from;

const hasMoved = () => at !== 0;

const hasWrapped = () => hasMoved() && !isAhead(at);

export const tabLandsOnlyOnAStopThatTakesFocus = () => !hasMoved() || takes(at);

export const tabStaysOnlyWhenNoOtherStopTakesFocus = () =>
  !pressed || hasMoved() || others().length === 0;

export const tabPassesOverNoStopThatTakesFocus = () =>
  !hasMoved() ||
  hasWrapped() ||
  others().every((stop) => !isAhead(stop) || (backwards ? stop <= at : stop >= at));

export const tabWrapsOnlyPastTheLastStop = () => !hasWrapped() || !others().some(isAhead);

export const aWrapReachesTheFarEnd = () =>
  !hasWrapped() || others().every((stop) => (backwards ? stop <= at : stop >= at));

export const focusStaysUntilAPress = () => pressed || !hasMoved();
