import { indexOrNoneIn, numberIn, numbersIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { listed } from "#/scripts/repository.ts";

const where = "the modals manager view";
const names = ["Account", "Settings", "Confirm"] as const;
const all = 3;

type Vars = { modals: TlaValue; shown: TlaValue; running: TlaValue };

function nameOf(modal: number): string {
  const name = names[modal];
  if (name === undefined) throw new Error(`${modal} is no modal of ${listed([...names])}.`);
  return name;
}

function inOrder(value: TlaValue): string[] {
  const modals =
    typeof value !== "object" || value === null || Array.isArray(value)
      ? numbersIn(value, where)
      : Object.entries(value)
          .sort(([left], [right]) => Number(left) - Number(right))
          .map(([, modal]) => numberIn(modal, where));
  return modals.map(nameOf);
}

export const title = `The open modals of one provider: ${listed([...names])}`;

export function state({ modals, running }: Vars): string {
  const open = inOrder(modals);
  const told = open.length === 0 ? "No modal open" : `${open.join(", then ")} open`;
  const close = running === "Null" ? null : indexOrNoneIn(running, where);
  if (close === null) return told;
  return `${told}, while onClose of ${close === all ? "each" : nameOf(close)} runs`;
}

export function step(action: string): string {
  const [verb, modal] = action.split("_");
  if (verb === "open") return `your code opens ${nameOf(Number(modal))}`;
  if (verb === "close") return `${nameOf(Number(modal))} is asked to close`;
  if (action === "closeAll") return "your code asks every modal to close";
  if (action === "finish") return "onClose has run";
  if (action === "fail") return "onClose throws";
  throw new Error(`${action} is no action of the modals manager model.`);
}
