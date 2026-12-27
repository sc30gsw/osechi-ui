import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "One Popover that keeps its own state, with closeOnEscape and closeOnClickOutside on";

type PopoverVars = {
  opened: TlaValue;
  asked: TlaValue;
  disabled: TlaValue;
  dismissed: TlaValue;
  focusReturned: TlaValue;
};

export function state({ opened, asked, disabled, dismissed, focusReturned }: PopoverVars) {
  const request = stringIn(asked, "the Popover view");
  return {
    Popover: opened === true ? (disabled === true ? "opened but disabled" : "open") : "closed",
    "Asked of the app": request,
    onDismiss: dismissed === true ? "just called" : "not called",
    Focus: focusReturned === true ? "just returned" : "left alone",
  };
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
  appGrants: "the app does what it was asked",
  appChanges: "the app changes opened",
  appDisables: "the app switches disabled",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the Popover model.`);
  return told;
}
