import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the clipboard view";

export const title = "What createClipboard shows as up to three copies land, fail, expire or reset";

const shown: Readonly<Record<string, string>> = {
  none: "Nothing shows",
  copied: "Copied shows",
  failed: "An error shows",
};

type Vars = { writes: TlaValue; latest: TlaValue; outcome: TlaValue };

function phasesOf({ writes }: Vars): string[] {
  if (!Array.isArray(writes)) throw new Error(`${where} knows no such list of copies.`);
  return writes.map((phase) => stringIn(phase, where));
}

export function state(vars: Vars): string[] {
  const outcome = wordsFor(shown, stringIn(vars.outcome, where), where);
  const latest = numberIn(vars.latest, where);
  const waits = phasesOf(vars)[latest - 1] === "pending";
  return [outcome, waits ? "the latest copy is on its way" : "no copy that counts is on its way"];
}

export function step(action: string, from: Vars, to: Vars): string {
  const { action: verb } = parseAction(action);
  const after = phasesOf(to);
  const settled = phasesOf(from).findIndex((phase, at) => phase !== after[at]) + 1;
  const counts = settled === numberIn(from.latest, where);
  if (verb === "ask") return "you copy";
  if (verb === "land") {
    return counts ? "the copy lands" : "an older copy lands and counts for nothing";
  }
  if (verb === "refuse") {
    return counts ? "the browser refuses the copy" : "an older copy fails and counts for nothing";
  }
  if (verb === "expire") return "the timeout ends";
  if (verb === "reset") return "you clear what shows";
  throw new Error(`${action} is no action of the clipboard model.`);
}
