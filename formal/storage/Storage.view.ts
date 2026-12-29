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

const steps: Readonly<Record<string, string>> = {
  start: "starts",
  settle: "takes what is stored, or stores its default",
  set: "stores a value",
  unset: "sets no value, which leaves its default",
  remove: "removes the value",
};

const pages: Readonly<Record<string, string>> = {
  here: "it hears of the other tab's change",
  there: "the other tab hears of a change",
};

export function step(label: string): string {
  const {
    action,
    parameters: [name],
  } = parseAction(label);
  if (action === "writeHere") return "a function with no hook stores a value";
  if (action === "dropHere") return "a function with no hook removes the value";
  if (action === "arrive") {
    return name === undefined
      ? "a tab hears of the other's change"
      : wordsFor(pages, stringIn(name, where), where);
  }
  const others = name === undefined ? "a hook" : "another hook";
  return `${name === "first" ? "it" : others} ${wordsFor(steps, action, where)}`;
}
