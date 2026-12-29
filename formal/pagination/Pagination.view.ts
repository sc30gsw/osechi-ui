import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the pagination view";

export const title = "Where focus sits in one Pagination as its page and its pages change";

type Vars = {
  page: TlaValue;
  disabled: TlaValue;
  focus: TlaValue;
  owed: TlaValue;
};

const places = {
  elsewhere: "Focus is in the app",
  owed: "An edge control was pressed and lost focus, and the app has not answered",
  nowhere: "Nothing has focus",
  active: "The active page has focus",
  page: "Another page has focus",
  edge: "An edge control has focus",
} as const;

const pages: readonly TlaValue[] = ["p1", "p2", "p3"];

function placeOf({ page, focus, owed }: Vars): string {
  if (focus === "elsewhere") return places.elsewhere;
  if (focus === "nowhere") return owed === "none" ? places.nowhere : places.owed;
  if (focus === `p${numberIn(page, where)}`) return places.active;
  return pages.includes(focus) ? places.page : places.edge;
}

export function state(vars: Vars): string {
  return vars.disabled === true ? "Every control is disabled" : placeOf(vars);
}

const steps: Readonly<Record<string, string>> = {
  moveFocus: "focus moves, or the browser takes it away",
  leave: "you press the page where nothing takes focus",
  pressOwn: "you press the focused control",
  take: "you press the focused control, and the app moves to its page",
  refuse: "you press the focused control, and the app keeps its page",
  write: "the app gives another page",
  resize: "the number of pages changes",
  switchDisabled: "the app disables every control, or enables them",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
