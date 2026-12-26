import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the tab hold view";

export const title = "Two nested focus traps and one beside them: who moves Tab";

type HoldVars = { on: TlaValue; focus: TlaValue };

export function state(vars: HoldVars): string {
  if (!Array.isArray(vars.on)) throw new Error(`${where} reads a set of traps.`);
  const on = vars.on.map((trap) => stringIn(trap, where));
  const focus = stringIn(vars.focus, where);
  if (on.includes(focus)) return `The ${focus} trap holds Tab`;
  if (focus === "inner" && on.includes("outer")) return "The outer trap holds Tab";
  return "The browser moves Tab";
}

export function step(action: string): string {
  if (action === "pressTab") return "the user presses Tab";
  if (/^turnOn_.+_/.test(action)) return "a trap turns on, and focus moves before the next task";
  if (action.startsWith("turnOn_")) return "a trap turns on";
  if (action.startsWith("turnOff_")) return "a trap turns off";
  if (action.startsWith("moveTo_") || action === "focusedElementGoes") {
    return "a click, a script or a removal moves focus";
  }
  throw new Error(`${action} is no action of the tab hold model.`);
}
