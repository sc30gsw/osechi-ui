import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "What one TableOfContents shows as the page scrolls and changes";

type TableOfContentsVars = {
  page: TlaValue;
  read: TlaValue;
  shown: TlaValue;
  active: TlaValue;
  focus: TlaValue;
};

const listed = (value: TlaValue) =>
  Array.isArray(value) && value.length > 0
    ? value.map((heading) => stringIn(heading, "TableOfContents")).join(", ")
    : "none";

export function state(vars: TableOfContentsVars): Record<string, string> {
  const active = numberIn(vars.active, "TableOfContents");
  return {
    "Headings on the page": listed(vars.page),
    Controls: `${listed(vars.shown)}${vars.read === true ? "" : ", from initialData"}`,
    "Active control": active === 0 ? "none" : String(active),
    Focus: stringIn(vars.focus, "TableOfContents"),
  };
}

const steps: Readonly<Record<string, string>> = {
  firstRead: "The headings are read for the first time.",
  reinitialize: "The app calls the function that reinitializeRef was given.",
  scroll: "The page scrolls to the other heading.",
  appearA: "Heading a comes onto the page.",
  appearB: "Heading b comes onto the page.",
  leaveA: "Heading a leaves the page.",
  leaveB: "Heading b leaves the page.",
  pressFirst: "The user presses the first control.",
  pressSecond: "The user presses the second control.",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the TableOfContents model.`);
  return told;
}
