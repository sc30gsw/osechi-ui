import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the editable value view";

export const title = "A value the reader edits in place, submits or cancels";

const steps: Readonly<Record<string, string>> = {
  edit: "you press the text",
  submit: "you press Enter",
  cancel: "you press Escape",
  set_0: "you write 0",
  set_1: "you write 1",
  set_0_submit: "you write 0 and press Enter at once",
  set_1_submit: "you write 1 and press Enter at once",
  lock_flip: "the page locks or unlocks it",
  write_0: "the page writes 0",
  write_1: "the page writes 1",
  app_opens: "the page opens the field",
  app_closes: "the page closes the field",
};

type EditableValueVars = { value: TlaValue; editing: TlaValue; locked: TlaValue };

export function state({ value, editing, locked }: EditableValueVars): string {
  const mode = booleanIn(editing, where) ? "Edits" : "Shows";
  return `${mode} ${numberIn(value, where)}${booleanIn(locked, where) ? ", locked" : ""}`;
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the editable value model.`);
  return told;
}
