import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { charactersIn } from "#/formal/mask/characters.ts";

const where = "the mask history view";

export const title = "What createMask holds and calls through edits, undo, redo, focus and reset";

type Vars = { raw: TlaValue; focused: TlaValue; called: TlaValue };

const steps: Readonly<Record<string, string>> = {
  type_1: "a character is typed",
  type_2: "a character is typed",
  backspace: "Backspace",
  undo: "Ctrl and Z, or Ctrl and Y",
  redo: "Ctrl and Z, or Ctrl and Y",
  focus: "you enter the field",
  blur: "you leave the field",
  reset: "the app clears the field",
};

const callbacks: Readonly<Record<string, string>> = {
  none: "",
  change: ", and onChangeRaw runs",
  complete: ", and onChangeRaw and onComplete run",
};

export function state({ raw, focused }: Vars): string {
  const value = ["Empty", "Unfinished", "Complete"][charactersIn(raw, where).length];
  return `${value} ${focused === true ? "with" : "without"} focus`;
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  const callback = callbacks[stringIn(to.called, where)];
  if (told === undefined || callback === undefined) {
    throw new Error(`${action} is no action of the mask history model.`);
  }
  return `${told}${callback}`;
}
