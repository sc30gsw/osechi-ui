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
  owed: "An edge control was pressed and lost focus, and the app has not answered",
  outside: "Focus is outside the pagination",
  active: "The active page has focus",
  other: "Another control has focus",
} as const;

function placeOf({ page, focus, owed }: Vars): string {
  if (focus === "elsewhere") return places.outside;
  if (focus === "nowhere") return owed === "none" ? places.outside : places.owed;
  return focus === `p${numberIn(page, where)}` ? places.active : places.other;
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
