import { parseAction } from "#/scripts/formal/state-graph.ts";
import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the multi-select view";

export const title = "How many values a MultiSelect of at most two holds as its user picks them";

const counts = ["No pill", "One pill", "Two pills, so no room is left", "Three pills"] as const;

export function state({ held }: { held: TlaValue }): string[] {
  const written = stringIn(held, where);
  const count = counts[written === "none" ? 0 : written.length];
  if (count === undefined) throw new Error(`${where}: no count of ${written}.`);
  return [count];
}

const steps: Readonly<Record<string, string | null>> = {
  choose: "you tap an option",
  erase: "you press Backspace",
  clear: "you empty the field",
  write: "the app sets the values",
  removeByItsPill: null,
  moveBack: null,
  drop: null,
  type: null,
  press: null,
  escape: null,
  leave: null,
};

export function step(action: string): string | null {
  const said = steps[parseAction(action).action];
  if (said === undefined) throw new Error(`${action} is no action of the multi-select model.`);
  return said;
}
