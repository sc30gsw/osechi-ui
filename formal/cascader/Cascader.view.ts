import { parseAction } from "#/scripts/formal/state-graph.ts";
import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the cascader view";

export const title = "Which column of a Cascader its user is in, and whether a path is chosen";

const columns = [
  "In the first column",
  "In the first column",
  "In the second column",
  "In the third column",
] as const;

const levelOf = (path: TlaValue) => {
  const written = stringIn(path, where);
  return written === "none" ? 0 : written.split("/").length;
};

export function state({ path, held }: { path: TlaValue; held: TlaValue }): string[] {
  const column = columns[levelOf(path)];
  if (column === undefined) throw new Error(`${where}: no column ${levelOf(path)}.`);
  return [column, stringIn(held, where) === "none" ? "no path is chosen" : "a path is chosen"];
}

const steps: Readonly<Record<string, string | null>> = {
  into: "you go on to the next column",
  back: "you return to the column before it",
  enter: "you confirm the option",
  press: "you tap an option",
  open: "you show the columns again",
  next: null,
  previous: null,
  first: null,
  last: null,
};

export function step(action: string): string | null {
  const said = steps[parseAction(action).action];
  if (said === undefined) throw new Error(`${action} is no action of the cascader model.`);
  return said;
}
