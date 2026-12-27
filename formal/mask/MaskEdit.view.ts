import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { charactersIn } from "#/formal/mask/characters.ts";

const where = "the mask edit view";

export const title =
  "What an edit leaves in a field whose first slot takes 1 and whose second takes 1 or 2";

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

function placeOf(caret: number): string {
  if (caret < 2) return "before both";
  return caret < 4 ? "between them" : "behind both";
}

export function state({ raw, start }: Vars): string {
  const chars = charactersIn(raw, where);
  const value = { "": "Empty", "1": "First slot filled", "2": "Only the second slot filled" }[
    chars
  ];
  return `${value ?? "Both slots filled"}, caret ${placeOf(numberIn(start, where))}`;
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the mask edit model.`);
  return told;
}
