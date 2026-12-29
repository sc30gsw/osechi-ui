import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the number input view";

export const title = "What NumberInput shows and tells as its user types, steps and leaves";

type Vars = { digits: TlaValue; told: TlaValue; reached: TlaValue };

const steps: Readonly<Record<string, string>> = {
  type: "the user types a character",
  erase: "the user presses Backspace",
  stepBy: "the user takes a step",
  leave: "the user leaves the field",
  appWrites: "the app writes a value",
};

const shapes: readonly (readonly [RegExp, string])[] = [
  [/^$/, "Empty"],
  [/^-?\.?$/, "A sign or a point with no digit yet"],
  [/\./, "A number with a decimal separator"],
  [/^-/, "A number below zero"],
];

export function state({ digits }: Vars): string {
  const shown = stringIn(digits, where);
  return shapes.find(([shape]) => shape.test(shown))?.[1] ?? "A whole number";
}

export function step(action: string, _: Vars, { told, reached }: Vars): string {
  const [name = ""] = action.split("(");
  const said = steps[name];
  if (said === undefined) throw new Error(`${action} is no action of the number input model.`);
  const calls = [
    stringIn(told, where) !== "none" && "onChange",
    stringIn(reached, where) === "min" && "onMinReached",
    stringIn(reached, where) === "max" && "onMaxReached",
  ].filter(Boolean);
  return calls.length === 0 ? said : `${said}, and ${calls.join(" and ")} run`;
}
