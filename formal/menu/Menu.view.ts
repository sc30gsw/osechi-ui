import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the menu view";

export const title = "When a Menu opens and closes with trigger click-hover and a delay";

type Vars = {
  opened: TlaValue;
  pinned: TlaValue;
  waiting: TlaValue;
  told: TlaValue;
  disabled: TlaValue;
};

const waits: Readonly<Record<string, string>> = {
  none: "",
  open: ", and an opening waits",
  close: ", and a closing waits",
};

const steps: Readonly<Record<string, string | null>> = {
  pressTarget: "the target is pressed",
  enterTarget: "the pointer comes to the target",
  leaveTarget: "the pointer leaves the target",
  enterDropdown: "the pointer comes to the dropdown",
  leaveDropdown: "the pointer leaves the dropdown",
  pressItem: "an item is pressed",
  dismiss: "Escape or a press outside",
  agentOpens: "an agent opens it",
  delayEnds: "the delay ends",
  switchDisabled: null,
  appSwitches: null,
};

export function state({ opened, pinned, waiting, disabled }: Vars): string {
  const shown = opened === true ? "The menu is open" : "The menu is closed";
  const held = pinned === true ? ", held by a press" : "";
  const off = disabled === true ? ", disabled" : "";
  return `${shown}${held}${off}${waits[stringIn(waiting, where)] ?? ""}`;
}

export function step(action: string, _: Vars, to: Vars): string | null {
  const said = steps[action];
  if (said === undefined) throw new Error(`${action} is no action of the menu model.`);
  if (said === null) return null;
  const told = stringIn(to.told, where);
  return told === "none" ? said : `${said}, and the menu tells its ${told}`;
}
