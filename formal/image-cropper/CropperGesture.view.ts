import { booleanIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the cropper gesture view";

export const title =
  "A mouse and two fingers over a cropper whose window can be moved and resized: what they do";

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
};

export function step(action: string, _from: Vars, to: Vars & { does: TlaValue }): string {
  if (action === "drop") return "the cropper is disabled, or gets another image or another window";
  const [kind] = action.split("_");
  if (kind === "release") {
    return stringIn(to.does, where) === "tap"
      ? "it is let go, and the place it tapped goes to the middle"
      : "a pointer is let go";
  }
  const told = steps[kind];
  if (told === undefined) throw new Error(`${action} is no action of the cropper gesture model.`);
  return told;
}
