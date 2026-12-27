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
  click: "The user presses the link.",
  preventedClick: "The user presses the link, and onClick prevents the default.",
  space: "The user presses Space.",
  heldSpace: "The user holds Space down, and the key repeats.",
  preventedSpace: "The user presses Space, and onKeyDown prevents the default.",
  take: "The app opens or closes them as asked.",
  refuse: "The app keeps its own state.",
  write: "The app turns opened by itself.",
  switchDisabled: "Disabled is switched.",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the NavLink model.`);
  return told;
}
