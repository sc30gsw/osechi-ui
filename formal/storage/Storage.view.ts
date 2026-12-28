import { parseAction } from "#/scripts/formal/state-graph.ts";
import { recordIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the storage view";

export const title = "What one hook shows beside another on its page and one in another tab";

type StorageVars = { stored: TlaValue; phase: TlaValue; held: TlaValue };

function ofFirst(record: TlaValue): string {
  return stringIn(recordIn(record, where).first, where);
}

export function state({ stored, phase, held }: StorageVars): string {
  const at = ofFirst(phase);
  if (at === "off") return "The hook has not started";
  if (at === "owes") return "It shows what it started with, and has yet to read the storage again";
  if (ofFirst(held) === stored) return "It shows what is stored";
  if (stored === "none") return "Nothing is stored, and it shows its default or what it last heard";
  return "It shows an older value, and has yet to hear of the new one";
}

const own: Readonly<Record<string, string>> = {
  start: "it starts",
  settle: "it reads the storage again, and stores its default where nothing is stored",
  set: "it sets a value",
  unset: "it sets no value, which stores its default",
  remove: "it removes the value",
};

const others: Readonly<Record<string, string>> = {
  start: "another hook starts",
  settle: "another hook takes what is stored, or stores its default",
  set: "another hook stores a value",
  unset: "another hook removes the value",
  remove: "another hook removes the value",
};

export function step(action: string): string {
  const {
    action: verb,
    parameters: [name],
  } = parseAction(action);
  if (verb === "writeHere") return "a function with no hook stores a value";
  if (verb === "dropHere") return "a function with no hook removes the value";
  if (verb === "arrive") {
    return name === "here"
      ? "it hears of the other tab's change"
      : "the other tab hears of a change";
  }
  return wordsFor(name === "first" ? own : others, verb, where);
}
