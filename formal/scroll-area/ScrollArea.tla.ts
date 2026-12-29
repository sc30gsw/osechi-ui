import {
  edgesAt,
  edgesReached,
  edgesStillHeld,
  type Extent,
  tellsOverflow,
} from "#/packages/core/src/scroll-area-states.ts";

type Place = "start" | "middle" | "end";

const range = 200;

const axes: readonly {
  readonly beginsAtEnd: boolean;
  readonly before: Readonly<Record<Place, number>>;
}[] = [
  { beginsAtEnd: false, before: { start: 0, middle: 100, end: 200 } },
  { beginsAtEnd: false, before: { start: 0.9, middle: 1, end: 199 } },
  { beginsAtEnd: false, before: { start: 0, middle: 198, end: 199.1 } },
  { beginsAtEnd: true, before: { start: 0, middle: 100, end: 200 } },
  { beginsAtEnd: true, before: { start: 1, middle: 199, end: 199.1 } },
  { beginsAtEnd: true, before: { start: 0.9, middle: 2, end: 200 } },
];

let place: Place = "start";
let overflows = false;
let seenStart = true;
let seenEnd = false;
let told = false;
let waiting = false;
let reachedStart = false;
let reachedEnd = false;
let said = false;

const isAtStart = () => place === "start";

const isAtEnd = () => !overflows || place === "end";

const extentsNow = (): readonly Extent[] =>
  axes.map(({ beginsAtEnd, before }) => {
    const passed = overflows ? before[place] : 0;
    return { before: passed, after: overflows ? range - passed : 0, beginsAtEnd };
  });

const edgesNow = () => {
  const edges = { start: isAtStart(), end: isAtEnd() };
  const isRead = extentsNow().every((extent) => {
    const read = edgesAt(extent);
    return read.start === edges.start && read.end === edges.end;
  });
  if (!isRead) throw new Error("eachEdgeIsReadWithinAPixelInBothDirections");
  return edges;
};

const say = (tells: boolean) => {
  said = tells;
  reachedStart = false;
  reachedEnd = false;
};

const see = ({ start, end }: { start: boolean; end: boolean }) => {
  seenStart = start;
  seenEnd = end;
};

const hear = () => {
  const now = edgesNow();
  const reached = edgesReached({ start: seenStart, end: seenEnd }, now);
  if (typeof reached.start !== "boolean" || typeof reached.end !== "boolean") {
    throw new Error("eachEdgeIsReportedOrNot");
  }
  say(false);
  reachedStart = reached.start;
  reachedEnd = reached.end;
  see(now);
};

export const scroll = (to: Place) => {
  if (!overflows || place === to) return;
  const wasMeasured = !waiting;
  place = to;
  hear();
  if (wasMeasured && ((to === "start" && !reachedStart) || (to === "end" && !reachedEnd))) {
    throw new Error("aScrollOfAMeasuredAreaReportsTheEdgeItArrivesAt");
  }
};

export const turn = (to: "start" | "end") => {
  if (to === "end" && !overflows) return;
  place = to;
  say(false);
  see(edgesNow());
};

export const scrollAcross = () => hear();

export const grow = () => {
  if (overflows && place !== "end") return;
  if (overflows) place = "middle";
  overflows = true;
  waiting = true;
  say(false);
};

export const shrink = () => {
  if (!overflows) return;
  const wasAtStart = isAtStart();
  overflows = false;
  place = "start";
  waiting = true;
  if (wasAtStart) say(false);
  else hear();
};

/** @fair */
export const measure = () => {
  if (!waiting) return;
  const before = { start: seenStart, end: seenEnd };
  waiting = false;
  say(tellsOverflow(told, overflows));
  told = overflows;
  see(edgesStillHeld(before, edgesNow()));
  if (seenStart !== (before.start && isAtStart()) || seenEnd !== (before.end && isAtEnd())) {
    throw new Error("aMeasureForgetsTheEdgesItHasLeftAlone");
  }
};

export const contentThatFitsIsAtTheStart = () => overflows || isAtStart();

export const anEdgeIsReportedOnlyWhereTheAreaIs = () =>
  (!reachedStart || isAtStart()) && (!reachedEnd || isAtEnd());

export const aMeasuredAreaRemembersOnlyTheEdgesItIsAt = () =>
  waiting || ((!seenStart || isAtStart()) && (!seenEnd || isAtEnd()));

export const aMeasuredAreaRemembersEachEdgeItIsAt = () =>
  waiting || ((!isAtStart() || seenStart) && (!(overflows && place === "end") || seenEnd));

export const aMeasuredAreaHasToldWhetherItOverflows = () => waiting || told === overflows;

type Before = { seenStart: boolean; seenEnd: boolean; told: boolean };

/** @always */
export const anEdgeIsReportedOnceUntilTheAreaLeavesIt = (before: Before) =>
  (!reachedStart || !before.seenStart) && (!reachedEnd || !before.seenEnd);

/** @always */
export const onlyAChangeOfTheOverflowIsTold = (before: Before) => said === (told !== before.told);

const nothingWaits = () => !waiting;

/** @leadsTo nothingWaits */
export const aChangeOfTheContentIsAlwaysMeasured = () => !nothingWaits();
