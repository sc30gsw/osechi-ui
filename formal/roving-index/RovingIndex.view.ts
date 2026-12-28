import { parseAction } from "#/scripts/formal/state-graph.ts";
import { booleansIn, numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the roving index view";
const none = -1;

type Vars = {
  total: TlaValue;
  disabled: TlaValue;
  active: TlaValue;
  focus: TlaValue;
  asked: TlaValue;
};

export const title =
  "Where Tab enters a roving group and where its keys move focus, two items, going round at the ends";

const presses: Readonly<Record<string, string>> = {
  next: "the arrow key forward",
  previous: "the arrow key back",
  nextInRow: "the arrow key forward in the row",
  previousInRow: "the arrow key back in the row",
  below: "the down arrow key",
  above: "the up arrow key",
  firstInRow: "Home",
  lastInRow: "End",
  first: "Home for the whole group",
  last: "End for the whole group",
};

function itemAt(value: TlaValue): string {
  return `item ${numberIn(value, where) + 1}`;
}

function isNone(value: TlaValue): boolean {
  return numberIn(value, where) === none;
}

export function state({ active, focus }: Vars): string {
  return `Tab enters at ${itemAt(active)}, focus is ${isNone(focus) ? "elsewhere" : `on ${itemAt(focus)}`}`;
}

function told(from: Vars, to: Vars): string {
  const moved = from.active !== to.active;
  if (isNone(to.asked)) return moved ? `, and onFocusChange gets ${itemAt(to.active)}` : "";
  return to.asked === to.active
    ? `, and onFocusChange gets ${itemAt(to.asked)}`
    : `, and onFocusChange gets ${itemAt(to.asked)}, then ${itemAt(to.active)}`;
}

function actOf(label: string, from: Vars, to: Vars): string | undefined {
  const {
    action,
    parameters: [value],
  } = parseAction(label);
  if (action === "press" && value === undefined) return "you press a key of the group";
  if (action === "press") return `you press ${wordsFor(presses, stringIn(value, where), where)}`;
  if (action === "focusOn") return `a script focuses ${itemAt(to.focus)}`;
  if (action === "click") return `you click ${itemAt(to.focus)}`;
  if (action === "setTotal") return `the group has ${numberIn(to.total, where)} items`;
  if (action !== "switchItem") return undefined;
  const before = booleansIn(from.disabled, where);
  const place = booleansIn(to.disabled, where).findIndex((isOff, index) => isOff !== before[index]);
  return `${itemAt(place)} is ${before[place] ? "enabled" : "disabled"}`;
}

export function step(label: string, from: Vars, to: Vars): string {
  const act = actOf(stringIn(label, where), from, to);
  if (act === undefined) throw new Error(`${label} is no action of the roving index model.`);
  return `${act}${told(from, to)}`;
}
