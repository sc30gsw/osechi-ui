import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "Whether the nested links of one NavLink are open, as it is pressed";

type NavLinkVars = {
  disabled: TlaValue;
  opened: TlaValue;
  asked: TlaValue;
};

export function state(vars: NavLinkVars): Record<string, string> {
  return {
    "Nested links": vars.opened === true ? "open" : "closed",
    "The app is asked for": vars.asked === "none" ? "nothing" : stringIn(vars.asked, "NavLink"),
    Link: vars.disabled === true ? "disabled" : "enabled",
  };
}

const steps: Readonly<Record<string, string>> = {
  click: "the user clicks the link",
  preventedClick: "the user clicks, and onClick prevents the default",
  space: "the user presses Space",
  preventedSpace: "the user presses Space, and onKeyDown prevents the default",
  take: "the app takes what it was asked for",
  refuse: "the app keeps its own state",
  write: "the app turns opened by itself",
  switchDisabled: "disabled is switched",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the NavLink model.`);
  return told;
}
