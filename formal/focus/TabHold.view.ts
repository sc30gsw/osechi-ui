import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the tab hold view";

export const title = "Which of two nested focus traps and one beside them moves Tab";

type HoldVars = { on: TlaValue; focus: TlaValue };

export function state(vars: HoldVars): string {
  if (!Array.isArray(vars.on)) throw new Error(`${where} reads a set of traps.`);
  const on = vars.on.map((trap) => stringIn(trap, where));
  const focus = stringIn(vars.focus, where);
  if (on.includes(focus)) return `The ${focus} trap holds Tab`;
  if (focus === "inner" && on.includes("outer")) return "The outer trap holds Tab";
  return "The browser moves Tab";
}

const steps: Readonly<Record<string, string>> = {
  turnOn: "a trap turns on",
  turnOnAsFocusMoves: "a trap turns on, and focus moves before the next task",
  turnOff: "a trap turns off",
  moveTo: "a click, a script or a removal moves focus",
  focusedElementGoes: "a click, a script or a removal moves focus",
  pressTab: "the user presses Tab",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
