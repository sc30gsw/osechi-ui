import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the Tooltip group view";

export const title = "Three Tooltips in one Tooltip.Group that has both delays";

type GroupVars = { waits: TlaValue; current: TlaValue; warm: TlaValue };

function changesWaitedFor(waits: TlaValue): string[] {
  if (typeof waits !== "object" || waits === null || Array.isArray(waits)) {
    throw new Error(`${where}: waits holds what each Tooltip waits for.`);
  }
  return Object.values(waits).map((change) => stringIn(change, where));
}

export function state({ waits, current, warm }: GroupVars): string {
  const waited = changesWaitedFor(waits);
  if (stringIn(current, where) !== "none") {
    return waited.includes("close") ? "One open, until closeDelay ends" : "One open";
  }
  if (warm === true) return "None open, and the next opens at once";
  return waited.includes("open") ? "None open, until openDelay ends" : "None open";
}

const steps: Readonly<Record<string, string>> = {
  pointerEnters: "the pointer enters a target",
  pointerLeaves: "the pointer leaves the target",
  focusShows: "the focus reaches a target",
  escape: "you press Escape",
  delayEnds: "the delay ends",
  groupRests: "no Tooltip opened in its place",
};

export function step(action: string): string {
  const told = steps[action.split("_")[0] ?? ""];
  if (told === undefined) throw new Error(`${action} is no action of the Tooltip group model.`);
  return told;
}
