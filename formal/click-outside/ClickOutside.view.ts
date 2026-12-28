import { parseAction } from "#/scripts/formal/state-graph.ts";
import { recordIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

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

function startOfFirst(start: TlaValue): string {
  return stringIn(recordIn(start, where).first, where);
}

export function state({ start }: Vars): string {
  return wordsFor(starts, startOfFirst(start), where);
}

function endOf(from: Vars, to: Vars): string {
  if (to.called === true) return "it goes up outside, and the handler runs";
  return state(from) === starts["outside"]
    ? "it goes up inside or where the page stops the event, or is cancelled, and nothing runs"
    : "it goes up or is cancelled, and nothing runs";
}

export function step(action: string, from: Vars, to: Vars): string {
  if (startOfFirst(from.start) === startOfFirst(to.start)) return "the other pointer moves";
  return ends.has(parseAction(action).action) ? endOf(from, to) : stepWords(steps, action, where);
}
