import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the scroll area view";

export const title = "One axis of an area that scrolls, as it scrolls and its content changes";

type Vars = {
  place: TlaValue;
  overflows: TlaValue;
  waiting: TlaValue;
  reachedStart: TlaValue;
  reachedEnd: TlaValue;
  said: TlaValue;
};

const places: Readonly<Record<string, string>> = {
  start: "It is at the start",
  middle: "It is between the ends",
  end: "It is at the end",
};

export function state({ place, overflows, waiting }: Vars): string {
  if (waiting === true) return "A change of its content is still to measure";
  if (overflows !== true) return "Its content fits";
  return `${wordsFor(places, stringIn(place, where), where)} of content that overflows`;
}

const arrivals: Readonly<Record<string, string>> = {
  start: "at the start",
  middle: "between the ends",
  end: "at the end",
};

const steps: Readonly<Record<string, string>> = {
  scroll: "a scroll arrives",
  turn: "the text turns and the area is",
  scrollAcross: "the other axis scrolls",
  grow: "the content becomes longer than it was",
  shrink: "the content gets shorter until it fits",
  measure: "the area looks at its size again",
};

export function step(action: string, _: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the scroll area model.`);
  const arrives = action === "scroll" || action === "turn";
  const place = wordsFor(arrivals, stringIn(to.place, where), where);
  const measured = to.overflows === true ? `and is ${place}` : "and its content fits";
  const reached = [
    ...(to.reachedStart === true ? ["the start is reported"] : []),
    ...(to.reachedEnd === true ? ["the end is reported"] : []),
    ...(to.said === true ? ["the overflow is told"] : []),
  ];
  return [
    arrives ? `${told} ${place}` : action === "measure" ? `${told} ${measured}` : told,
    ...reached,
  ].join(", ");
}
