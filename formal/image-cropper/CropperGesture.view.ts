import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the cropper gesture view";

export const title =
  "What a mouse and two fingers do over a cropper whose window can be moved and resized";

type Vars = { kind: TlaValue; firstMoves: TlaValue; still: TlaValue };

const carried: Readonly<Record<string, string>> = { image: "the image", window: "the window" };

export function state({ kind, firstMoves, still }: Vars): string {
  switch (stringIn(kind, where)) {
    case "none":
      return "Nothing is pressed";
    case "resize":
      return "One pointer pulls a corner";
    case "pinch":
      return "Two fingers pinch";
    default: {
      const moves = carried[stringIn(firstMoves, where)];
      return booleanIn(still, where)
        ? `One pointer holds ${moves}, and has not travelled`
        : `One pointer drags ${moves}`;
    }
  }
}

const steps: Readonly<Record<string, string>> = {
  press: "a pointer presses",
  nudge: "a pointer trembles",
  pull: "a pointer travels",
  cancel: "the browser cancels a pointer",
  drop: "the cropper is disabled, or gets another image or another window",
  release: "a pointer is let go",
};

export function step(label: string, _: Vars, to: Vars & { does: TlaValue }): string {
  return stringIn(to.does, where) === "tap"
    ? "it is let go, and the place it tapped goes to the middle"
    : stepWords(steps, label, where);
}
