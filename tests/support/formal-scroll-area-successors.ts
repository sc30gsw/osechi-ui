import {
  edgesAt,
  edgesReached,
  edgesStillHeld,
  type Extent,
  type ScrollEdges,
  tellsOverflow,
} from "#/packages/core/src/scroll-area-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "ScrollArea";

export type Axis = {
  readonly beginsAtEnd: boolean;
  readonly before: Readonly<Record<string, number>>;
};

const range = 200;

export const axes = {
  "left to right": { beginsAtEnd: false, before: { start: 0, middle: 100, end: 200 } },
  "left to right, a pixel from the start and two from the end": {
    beginsAtEnd: false,
    before: { start: 0.9, middle: 1, end: 199 },
  },
  "left to right, two pixels from the end": {
    beginsAtEnd: false,
    before: { start: 0, middle: 198, end: 199.1 },
  },
  "right to left": { beginsAtEnd: true, before: { start: 0, middle: 100, end: 200 } },
  "right to left, a pixel from the right and at the left": {
    beginsAtEnd: true,
    before: { start: 1, middle: 199, end: 199.1 },
  },
  "right to left, two pixels from the left": {
    beginsAtEnd: true,
    before: { start: 0.9, middle: 2, end: 200 },
  },
} as const satisfies Readonly<Record<string, Axis>>;

function extentAt({ beginsAtEnd, before }: Axis, place: string, overflows: boolean): Extent {
  const passed = before[place];
  const extent = overflows
    ? passed !== undefined && { before: passed, after: range - passed, beginsAtEnd }
    : { before: 0, after: 0, beginsAtEnd };
  if (extent === false) throw new Error(`${where}: the model is at ${place}, no place.`);
  return extent;
}

const nothingReached = { reachedStart: false, reachedEnd: false };

export function scrollAreaSuccessors(
  vars: Vars,
  held = edgesStillHeld,
  axis: Axis = axes["left to right"],
): Successor[] {
  const place = stringIn(vars.place, where);
  const overflows = booleanIn(vars.overflows, where);
  const told = booleanIn(vars.told, where);
  const seen: ScrollEdges = {
    start: booleanIn(vars.seenStart, where),
    end: booleanIn(vars.seenEnd, where),
  };
  const step = (label: string, changed: Vars): Successor => ({
    label,
    to: { ...vars, said: false, ...nothingReached, ...changed },
  });
  const heard = (at: string, over: boolean): Vars => {
    const now = edgesAt(extentAt(axis, at, over));
    const reached = edgesReached(seen, now);
    return {
      seenStart: now.start,
      seenEnd: now.end,
      reachedStart: reached.start,
      reachedEnd: reached.end,
    };
  };
  const scrolls = Object.keys(axis.before)
    .filter((to) => overflows && to !== place)
    .map((to) => step(`scroll_${to}`, { place: to, ...heard(to, overflows) }));
  const turns = ["start", "end"]
    .filter((to) => overflows || to === "start")
    .map((to) => {
      const now = edgesAt(extentAt(axis, to, overflows));
      return step(`turn_${to}`, { place: to, seenStart: now.start, seenEnd: now.end });
    });
  const grows =
    !overflows || place === "end"
      ? [step("grow", { overflows: true, place: overflows ? "middle" : place, waiting: true })]
      : [];
  const shrinks = overflows
    ? [
        step("shrink", {
          overflows: false,
          place: "start",
          waiting: true,
          ...(place === "start" ? {} : heard("start", false)),
        }),
      ]
    : [];
  const kept = held(seen, edgesAt(extentAt(axis, place, overflows)));
  const measures = booleanIn(vars.waiting, where)
    ? [
        step("measure", {
          waiting: false,
          seenStart: kept.start,
          seenEnd: kept.end,
          said: tellsOverflow(told, overflows),
          told: overflows,
        }),
      ]
    : [];
  return [
    ...scrolls,
    ...turns,
    step("scrollAcross", heard(place, overflows)),
    ...grows,
    ...shrinks,
    ...measures,
  ];
}
