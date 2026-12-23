import { numberIn, numbersIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the mask edit view";

export const title = "What an edit leaves in a field with the mask (9-9";

type Vars = { raw: TlaValue; start: TlaValue; end: TlaValue };

const steps: Readonly<Record<string, string>> = {
  type_1: "1 is typed",
  type_2: "2 is typed",
  paste: "12 is pasted",
  backspace: "Backspace",
  deleteKey: "Delete",
  eraseToStart: "Ctrl and Backspace",
  cut: "the selection is cut",
  phoneBackspace: "a phone's keyboard erases",
  arrowRight: "the right arrow",
  arrowLeft: "the left arrow",
  click: "a click",
};

export function state({ raw, start, end }: Vars): string {
  const [from, to] = [numberIn(start, where), numberIn(end, where)];
  const place = from === to ? `the caret at ${from}` : `${from} to ${to} selected`;
  return `The value is "${numbersIn(raw, where).join("")}", with ${place}`;
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the mask edit model.`);
  return told;
}
