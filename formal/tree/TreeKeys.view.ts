import { numberIn, numbersIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "The nodes src, components in it, Button in that, and readme, one selected at most";

type TreeKeysVars = {
  focused: TlaValue;
  selected: TlaValue;
};

const where = "the TreeKeys view";

const names = ["src", "components", "Button", "readme"];

export function state({ focused, selected }: TreeKeysVars) {
  return {
    Focus: names[numberIn(focused, where) - 1],
    Selection: numbersIn(selected, where).length === 0 ? "none" : "one node",
  };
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

export function step(action: string): string {
  const told = steps[action.split("_")[0]];
  if (told === undefined) throw new Error(`${action} is no action of the TreeKeys model.`);
  return told;
}
