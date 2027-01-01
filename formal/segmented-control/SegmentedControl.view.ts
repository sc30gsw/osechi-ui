import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "Which segment a SegmentedControl shows, and what it asks its app for";

type Vars = { value: TlaValue; off: TlaValue; readOnly: TlaValue; asked: TlaValue };

const steps: Readonly<Record<string, string>> = {
  press: "the user presses a segment",
  reset: "the form is reset",
  appWrites: "the app writes a value",
  switchReadOnly: "the app turns readOnly on or off",
  switchOff: "the app disables another segment, or none",
};

export function state({ value, first, readOnly }: Vars & { first: TlaValue }): string {
  const shown = value === first ? "The first segment shows" : "Another segment shows";
  return readOnly === true ? `${shown}, read only` : shown;
}

export function step(action: string, _: Vars, { asked }: Vars): string {
  const [name = ""] = action.split("(");
  const said = steps[name];
  if (said === undefined) throw new Error(`${action} is no action of the segmented control model.`);
  return asked === "none" ? said : `${said}, which calls onChange`;
}
