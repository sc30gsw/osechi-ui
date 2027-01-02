import { parseAction } from "#/scripts/formal/state-graph.ts";
import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the tags input view";

export const title = "How many tags a TagsInput of at most two holds as its user writes them";

const counts = ["No tag", "One tag", "Two tags, so no room is left", "Three tags"] as const;

export function state({ held }: { held: TlaValue }): string[] {
  const written = stringIn(held, where);
  const count = counts[written === "none" ? 0 : written.length];
  if (count === undefined) throw new Error(`${where}: no count of ${written}.`);
  return [count];
}

const steps: Readonly<Record<string, string | null>> = {
  enter: "you write a tag",
  erase: "you press Backspace",
  clear: "you empty the field",
  write: "the app sets the tags",
  choose: null,
  endTheTag: null,
  escape: null,
  leave: null,
  mendTheLast: null,
  pasteOverTheText: null,
  press: null,
  removeTheFirst: null,
  type: null,
};

export function step(action: string): string | null {
  const said = steps[parseAction(action).action];
  if (said === undefined) throw new Error(`${action} is no action of the tags input model.`);
  return said;
}
