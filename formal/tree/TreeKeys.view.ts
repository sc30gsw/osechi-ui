import { booleansIn, numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

export const title =
  "The nodes src, components in it, Button in that, and readme, one selected at most";

type TreeKeysVars = {
  focused: TlaValue;
  selected: TlaValue;
};

const where = "the TreeKeys view";

export function state({ focused, selected }: TreeKeysVars) {
  const nodes = booleansIn(selected, where);
  if (!nodes.includes(true)) return "No node is selected";
  return nodes[numberIn(focused, where) - 1] === true
    ? "The node with the focus is selected"
    : "Another node than the one with the focus is selected";
}

const steps: Readonly<Record<string, string>> = {
  click: "you press a node",
  shiftClick: "you press a node with Shift",
  press: "you press a key",
  shiftPress: "you press Shift and an arrow key",
  appDeselects: "the app deselects a node",
  appToggles: "the app selects or deselects a node",
  appClears: "the app clears the selection",
};

export function step(label: string): string {
  return stepWords(steps, label, where);
}
