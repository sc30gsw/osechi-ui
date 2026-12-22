import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the click outside view";

export const title =
  "One of two pointers on a page with a click-outside region, whatever the other one does";

const starts: Readonly<Record<string, string>> = {
  none: "The pointer is up",
  inside: "It pressed inside the region",
  outside: "It pressed outside the region",
  left: "It pressed outside, on an element that has left the page",
};

const steps: Readonly<Record<string, string>> = {
  downInside: "it goes down inside",
  downHidden: "it goes down inside",
  downOutside: "it goes down outside",
  targetLeaves: "the pressed element leaves the page",
};

const ends = new Set(["upInside", "upOutside", "upStopped", "cancel"]);

type Vars = { start: TlaValue; called: TlaValue };

export function state({ start }: Vars): string {
  if (typeof start !== "object" || start === null || Array.isArray(start)) {
    throw new Error(`${where} reads a start for each pointer.`);
  }
  const told = starts[stringIn(start["first"], where)];
  if (told === undefined) throw new Error(`${where} knows no such start.`);
  return told;
}

function endOf(from: Vars, to: Vars): string {
  if (to.called === true) return "it goes up outside, and the handler runs";
  return state(from) === starts["outside"]
    ? "it goes up inside or where the page stops the event, or is cancelled, and nothing runs"
    : "it goes up or is cancelled, and nothing runs";
}

export function step(action: string, from: Vars, to: Vars): string {
  const [verb = "", pointer] = action.split("_");
  if (pointer !== "first") return "the other pointer moves";
  const told = ends.has(verb) ? endOf(from, to) : steps[verb];
  if (told === undefined) throw new Error(`${action} is no action of the click outside model.`);
  return told;
}
