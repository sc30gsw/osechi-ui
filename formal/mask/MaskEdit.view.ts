import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { charactersIn } from "#/formal/mask/characters.ts";

const where = "the mask edit view";
const slotsBefore = [0, 0, 1, 1, 2];

export const title = "What an edit leaves in a field with the mask (9-9";

type Vars = { raw: TlaValue; start: TlaValue };

const steps: Readonly<Record<string, string>> = {
  type_1: "a character is typed",
  type_2: "a character is typed",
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

export function state({ raw, start }: Vars): string {
  const count = charactersIn(raw, where);
  if (count === 0) return "Empty";
  const before = Math.min(slotsBefore[numberIn(start, where)], count);
  return `${count} of 2 filled, ${before} before the caret`;
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the mask edit model.`);
  return told;
}
