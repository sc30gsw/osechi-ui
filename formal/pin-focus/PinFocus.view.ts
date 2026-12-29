import { parseAction } from "#/scripts/formal/state-graph.ts";
import { booleanIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the pin focus view";

export const title = "Which cell of a PinInput the commands of createPinInput move to";

type Vars = { length: TlaValue; shown: TlaValue; now: TlaValue; last: TlaValue };

export function state(vars: Vars): string[] {
  if (!booleanIn(vars.shown, where)) return ["No PinInput shows the code"];
  const now = numberIn(vars.now, where);
  if (now !== -1)
    return [now === 0 ? "The first cell has the focus" : "A later cell has the focus"];
  const last = numberIn(vars.last, where);
  return [last === -1 ? "No cell had the focus yet" : "No cell has the focus, and one had it"];
}

const words: Readonly<Record<string, string>> = {
  press: "you press a cell",
  focus: "the app names a cell",
  focusNext: "the app asks for the next cell",
  focusPrevious: "the app asks for the previous cell",
  blur: "you leave the cells",
  resize: "the number of cells changes",
  connect: "a PinInput gets or loses the controller",
};

export function step(action: string): string {
  return wordsFor(words, parseAction(action).action, where);
}
