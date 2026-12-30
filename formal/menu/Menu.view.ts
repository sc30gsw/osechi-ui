import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the menu view";

export const title = "When a Menu opens and closes with trigger click-hover and a delay";

type Vars = {
  opened: TlaValue;
  pinned: TlaValue;
  waiting: TlaValue;
  disabled: TlaValue;
};

const steps: Readonly<Record<string, string | null>> = {
  pressTarget: "the target is pressed",
  enterTarget: "the pointer comes",
  leaveTarget: "the pointer leaves the target",
  enterDropdown: "the pointer comes",
  leaveDropdown: "the pointer leaves the dropdown",
  pressItem: "an item, Escape or a press outside closes it",
  dismiss: "an item, Escape or a press outside closes it",
  agentOpens: "an agent opens it",
  delayEnds: "the delay ends",
  switchDisabled: null,
  appSwitches: null,
};

export function state({ opened, pinned, waiting }: Vars): string {
  const held = pinned === true ? ", held by a press" : "";
  const asked = stringIn(waiting, where);
  if (opened === true) return `Open${held}${asked === "close" ? ", about to close" : ""}`;
  return asked === "open" ? `Closed, about to open${held}` : "Closed";
}

export function step(action: string, _: Vars, to: Vars): string | null {
  const said = steps[action];
  if (said === undefined) throw new Error(`${action} is no action of the menu model.`);
  return said === null || to.disabled !== true ? said : `${said} while it is disabled`;
}
