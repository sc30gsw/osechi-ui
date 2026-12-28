import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "When a full-screen dropzone covers the page";

type Vars = { shown: TlaValue; active: TlaValue; place: TlaValue; files: TlaValue };

export function state({ shown, active, place, files }: Vars): string {
  if (active !== true) return "It is off";
  if (shown === true) return "It covers the page";
  if (place === "away") return "It waits for a drag";
  return files === true
    ? "It is hidden: the drag began before it was on"
    : "It is hidden: text is dragged";
}

const steps: Readonly<Record<string, string>> = {
  come: "files are dragged onto the page",
  text: "text is dragged onto the page",
  move: "the pointer moves to another element",
  goAway: "the pointer takes them off the page",
  release: "they are dropped",
  removeUnderIt: "the element under the pointer is removed",
  switchActive: "your code turns it on or off",
};

export function step(action: string): string {
  const [verb = ""] = action.split("_");
  const told = steps[verb];
  if (told === undefined) {
    throw new Error(`${action} is no action of the full-screen dropzone model.`);
  }
  return told;
}
