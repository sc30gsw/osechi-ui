import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Popover that keeps its own state, with closeOnEscape and closeOnClickOutside on";

type PopoverVars = {
  opened: TlaValue;
  disabled: TlaValue;
  dismissed: TlaValue;
  focusReturned: TlaValue;
};

export function state({ opened, disabled }: PopoverVars): string {
  if (disabled === true) return opened === true ? "Opened, but disabled" : "Closed and disabled";
  return opened === true ? "Open" : "Closed";
}

const steps: Readonly<Record<string, string>> = {
  pressTarget: "you press the target",
  pressContextMenu: "you right-click its context area",
  pressOutside: "you press the page outside",
  escapeInside: "you press Escape in the dropdown",
  escapeElsewhere: "you press Escape on the target",
  back: "you use the return gesture of a phone",
  agentOpens: "an agent opens it",
  agentCloses: "an agent closes it",
  groupMovesOn: "another Popover of its Popover.Group opens",
  appGrants: "the app does what it was asked",
  appChanges: "the app changes opened",
  appDisables: "the app switches disabled",
};

export function step(action: string, _from: PopoverVars, to: PopoverVars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the Popover model.`);
  const dismissed = to.dismissed === true ? ", and onDismiss is called" : "";
  const returned = to.focusReturned === true ? ", and the focus goes back" : "";
  return `${told}${dismissed}${returned}`;
}
