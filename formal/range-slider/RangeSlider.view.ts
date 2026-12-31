import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "Which thumb of RangeSlider moves, and where it leaves the two values";

type Vars = { held: TlaValue; from: TlaValue; to: TlaValue };

const steps: Readonly<Record<string, string>> = {
  press: "the pointer goes down on the track",
  pressThumb: "the pointer goes down on a thumb",
  dragTo: "the pointer moves",
  key: "the user presses a key on a thumb",
  release: "the user lets go",
};

export function state({ held }: Vars): string {
  if (held === "none") return "At rest";
  if (held === "undecided") return "Pressed where both thumbs are";
  return held === 0 ? "Dragging the lower thumb" : "Dragging the upper thumb";
}

export function step(action: string, before: Vars, after: Vars): string {
  const [name] = action.split("(");
  const said = steps[name];
  if (said === undefined) throw new Error(`${action} is no action of the range slider model.`);
  const moved = [
    before.from !== after.from && "the lower value",
    before.to !== after.to && "the upper value",
  ].filter(Boolean);
  return moved.length === 0 ? said : `${said}, and ${moved.join(" and ")} changes`;
}
