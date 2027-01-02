import { numberIn, stringsIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the toolbar view";
const none = 0;

type Vars = { loop: TlaValue; toggles: TlaValue; focus: TlaValue; tabStop: TlaValue };

export const title =
  "Where Tab enters a toolbar and where its keys move focus, for up to three toggles that come, go and are disabled";

export function state({ toggles, focus, tabStop }: Vars): string {
  const enabled = stringsIn(toggles, where).flatMap((condition, at) =>
    condition === "enabled" ? [at + 1] : [],
  );
  if (enabled.length === 0) return "No toggle takes a press";
  const which = numberIn(tabStop, where) === enabled[0] ? "the first toggle" : "a later toggle";
  return numberIn(focus, where) === none
    ? `Focus is elsewhere, and Tab enters at ${which}`
    : `Focus is on ${which}`;
}

const steps: Readonly<Record<string, string>> = {
  press: "you press a key",
  focusOn: "you click a toggle",
  leave: "focus leaves",
  change: "a toggle comes, goes, is disabled or enabled",
  turnLoop: "loop changes",
};

export function step(label: string): string {
  return stepWords(steps, label, where);
}
