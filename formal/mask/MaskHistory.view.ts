import { numbersIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the mask history view";

export const title = "What createMask holds and calls through edits, undo, redo, focus and reset";

type Vars = {
  raw: TlaValue;
  focused: TlaValue;
  undone: TlaValue;
  redone: TlaValue;
  called: TlaValue;
};

const steps: Readonly<Record<string, string>> = {
  type_1: "1 is typed",
  type_2: "2 is typed",
  backspace: "Backspace",
  undo: "undo",
  redo: "redo",
  focus: "the field takes focus",
  blur: "the field loses focus",
  reset: "reset",
};

const callbacks: Readonly<Record<string, string>> = {
  none: "",
  change: ", and onChangeRaw runs",
  complete: ", and onChangeRaw and onComplete run",
};

function left(entries: TlaValue): number {
  if (!Array.isArray(entries)) throw new Error(`${where} shows no history.`);
  return entries.length;
}

export function state({ raw, focused, undone, redone }: Vars): string {
  const place = focused === true ? "with focus" : "without focus";
  const steps = `${left(undone)} to undo and ${left(redone)} to redo`;
  return `The value is "${numbersIn(raw, where).join("")}" ${place}, ${steps}`;
}

export function step(action: string, _from: Vars, to: Vars): string {
  const told = steps[action];
  const callback = callbacks[stringIn(to.called, where)];
  if (told === undefined || callback === undefined) {
    throw new Error(`${action} is no action of the mask history model.`);
  }
  return `${told}${callback}`;
}
