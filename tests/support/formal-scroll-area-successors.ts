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

const extents: Readonly<Record<string, Extent>> = {
  start: { before: 0, after: 200 },
  middle: { before: 100, after: 100 },
  end: { before: 200, after: 0 },
};

function extentAt(place: string, overflows: boolean): Extent {
  const extent = overflows ? extents[place] : { before: 0, after: 0 };
  if (extent === undefined) throw new Error(`${where}: the model is at ${place}, no place.`);
  return extent;
}

const nothingReached = { reachedStart: false, reachedEnd: false };

export function scrollAreaSuccessors(vars: Vars, held = edgesStillHeld): Successor[] {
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
    const now = edgesAt(extentAt(at, over));
    const reached = edgesReached(seen, now);
    return {
      seenStart: now.start,
      seenEnd: now.end,
      reachedStart: reached.start,
      reachedEnd: reached.end,
    };
  };
  const scrolls = Object.keys(extents)
    .filter((to) => overflows && to !== place)
    .map((to) => step(`scroll_${to}`, { place: to, ...heard(to, overflows) }));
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
  const kept = held(seen, edgesAt(extentAt(place, overflows)));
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
    step("scrollAcross", heard(place, overflows)),
    ...grows,
    ...shrinks,
    ...measures,
  ];
}
