import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the pagination view";

export const title = "Where focus sits in one Pagination as its page and its pages change";

type Vars = {
  owner: TlaValue;
  page: TlaValue;
  total: TlaValue;
  disabled: TlaValue;
  focus: TlaValue;
  owed: TlaValue;
};

const states = {
  disabled: "Every control is disabled",
  elsewhere: "Focus is in the app",
  owed: "An edge control was pressed and lost focus, and the app has not answered",
  nowhere: "Nothing has focus",
  active: "The active page has focus",
  page: "Another page has focus",
  edge: "An edge control has focus",
} as const;

export function state({ page, disabled, focus, owed }: Vars): string {
  if (disabled === true) return states.disabled;
  if (focus === "elsewhere") return states.elsewhere;
  if (focus === "nowhere") return owed === "none" ? states.nowhere : states.owed;
  if (focus === `p${numberIn(page, where)}`) return states.active;
  return stringIn(focus, where).startsWith("p") && focus !== "previous" ? states.page : states.edge;
}

const steps: Readonly<Record<string, string>> = {
  focus: "focus moves, or the browser takes it away",
  leave: "the user presses the page where nothing takes focus",
  press: "the user presses the focused control",
  take: "the user presses the focused control, and the app moves to its page",
  refuse: "the user presses the focused control, and the app keeps its page",
  write: "the app gives another page",
  resize: "the number of pages changes",
  switch: "the app disables every control, or enables them",
};

export function step(action: string): string {
  const [name] = action.split("_");
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the pagination model.`);
  return told;
}
