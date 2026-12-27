import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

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

export function state({ place, overflows, waiting }: Vars): string[] {
  const at = places[stringIn(place, where)];
  if (at === undefined) throw new Error(`${where}: ${stringIn(place, where)} is no place.`);
  return [
    overflows === true ? `${at} of content that overflows` : "Its content fits",
    waiting === true ? "The change is still to measure" : "It is measured",
  ];
}

const steps: Readonly<Record<string, string>> = {
  scroll_start: "a scroll arrives at the start",
  scroll_middle: "a scroll arrives between the ends",
  scroll_end: "a scroll arrives at the end",
  turn_start: "the text turns and the area is at the start",
  turn_end: "the text turns and the area is at the end",
  scrollAcross: "the other axis scrolls",
  grow: "the content becomes longer than it was",
  shrink: "the content gets shorter until it fits",
  measure: "the area looks at its size again",
};

export function step(action: string, _: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the scroll area model.`);
  const reached = [
    ...(to.reachedStart === true ? ["the start is reported"] : []),
    ...(to.reachedEnd === true ? ["the end is reported"] : []),
    ...(to.said === true ? ["the overflow is told"] : []),
  ];
  return [told, ...reached].join(", ");
}
