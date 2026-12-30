import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the editable value view";

export const title = "A value the reader edits in place, submits or cancels";

const steps: Readonly<Record<string, string>> = {
  edit: "you press the text",
  submit: "you press Enter",
  cancel: "you press Escape",
  set: "you write",
  setThenSubmit: "you press Enter as you write",
  lockFlip: "the page locks or unlocks it",
  write: "the page writes",
  appOpens: "the page opens the field",
  appCloses: "the page closes the field",
};

type EditableValueVars = { value: TlaValue; editing: TlaValue };

export function state({ value, editing }: EditableValueVars): string {
  const mode = booleanIn(editing, where) ? "Edits" : "Shows";
  return `${mode} ${numberIn(value, where)}`;
}

const writes: readonly string[] = ["set", "setThenSubmit", "write"];

export function step(action: string, _from: EditableValueVars, to: EditableValueVars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the editable value model.`);
  return writes.includes(action) ? `${told} ${numberIn(to.value, where)}` : told;
}
