import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "What one TableOfContents shows as the page scrolls and changes";

type TableOfContentsVars = {
  read: TlaValue;
  shown: TlaValue;
  active: TlaValue;
};

const listed = (headings: TlaValue) =>
  Object.values(headings ?? {})
    .map((heading) => stringIn(heading, "TableOfContents"))
    .join(", ") || "none";

export function state(vars: TableOfContentsVars): Record<string, string> {
  const active = numberIn(vars.active, "TableOfContents");
  return {
    Controls: `${listed(vars.shown)}${vars.read === true ? "" : ", from initialData"}`,
    "Active control": ["none", "the first", "the second"][active],
  };
}

const steps: Readonly<Record<string, string>> = {
  firstRead: "The headings are read for the first time.",
  reinitialize: "The app asks for the headings to be read again.",
  scroll: "The other heading comes to the top of the window.",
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
