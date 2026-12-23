import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the clipboard view";

export const title = "What createClipboard shows as up to three copies land, fail, expire or reset";

const shown: Readonly<Record<string, string>> = {
  none: "Nothing shows",
  copied: "Copied shows",
  failed: "An error shows",
};

type Vars = { writes: TlaValue; latest: TlaValue; outcome: TlaValue };

function isPending({ writes }: Vars, copy: number): boolean {
  if (typeof writes !== "object" || writes === null) {
    throw new Error(`${where} knows no such list of copies.`);
  }
  const phase: unknown = Array.isArray(writes) ? writes[copy - 1] : writes[copy];
  return phase === "pending";
}

export function state(vars: Vars): string[] {
  const outcome = shown[stringIn(vars.outcome, where)];
  if (outcome === undefined) throw new Error(`${where} knows no such outcome.`);
  const latest = numberIn(vars.latest, where);
  const waits = latest !== 0 && isPending(vars, latest);
  const dropped = [1, 2, 3].some((copy) => copy !== latest && isPending(vars, copy));
  return [
    outcome,
    waits ? "the latest copy is on its way" : "no copy that counts is on its way",
    ...(dropped ? ["an older copy is still out"] : []),
  ];
}

export function step(action: string, from: Vars): string {
  const [verb, copy] = action.split("_");
  const counts = Number(copy) === numberIn(from.latest, where);
  if (verb === "ask") return "you copy";
  if (verb === "land")
    return counts ? "the copy lands" : "an older copy lands and counts for nothing";
  if (verb === "refuse") {
    return counts ? "the browser refuses the copy" : "an older copy fails and counts for nothing";
  }
  if (verb === "expire") return "the timeout ends";
  if (verb === "reset") return "you clear what shows";
  throw new Error(`${action} is no action of the clipboard model.`);
}
