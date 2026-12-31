import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the mask edit view";

export const title =
  "What an edit leaves in a field whose first slot takes 1 and whose second takes 1 or 2";

type Vars = { raw: TlaValue };

const steps: Readonly<Record<string, string>> = {
  typeChar: "a character is typed",
  paste: "two characters come from the clipboard",
  backspace: "Backspace, with a key or a phone's keyboard",
  phoneBackspace: "Backspace, with a key or a phone's keyboard",
  deleteKey: "Delete",
  eraseToStart: "Ctrl and Backspace",
  cut: "the selected characters go to the clipboard",
  arrowRight: "an arrow key",
  arrowLeft: "an arrow key",
  click: "the mouse puts the caret at the value's end",
};

const values: Readonly<Record<string, string>> = {
  "": "Both slots are empty",
  "1": "The first slot is filled",
  "2": "Only the second slot is filled",
};

export function state({ raw }: Vars): string {
  return values[stringIn(raw, where)] ?? "Both slots are filled";
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the mask edit model.`);
  return told;
}
