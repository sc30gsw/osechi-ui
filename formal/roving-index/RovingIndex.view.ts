import { numberIn, numbersIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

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
  "Where Tab enters a roving group and where its keys move focus, three items with the second disabled, going round at the ends";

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

function actOf(label: string, to: Vars): string | undefined {
  const [action, value] = label.split("_");
  if (action === "press") return presses[value] && `you press ${presses[value]}`;
  if (action === "focusOn") return `a script focuses ${itemAt(to.focus)}`;
  if (action === "click") return `you click ${itemAt(to.focus)}`;
  if (action === "setTotal") return `the group has ${numberIn(to.total, where)} items`;
  if (action !== "switch") return undefined;
  const isOff = numbersIn(to.disabled, where).includes(Number(value));
  return `item ${Number(value) + 1} is ${isOff ? "disabled" : "enabled"}`;
}

export function step(label: string, from: Vars, to: Vars): string {
  const act = actOf(stringIn(label, where), to);
  if (act === undefined) throw new Error(`${label} is no action of the roving index model.`);
  return `${act}${told(from, to)}`;
}
