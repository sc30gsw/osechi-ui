import { parseAction } from "#/scripts/formal/state-graph.ts";
import { numbersIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the modals manager view";
const none = -1;

type Vars = { modals: TlaValue; running: TlaValue };

export const title = "The open modals of one provider, and the onClose it is running";

function openIn(modals: TlaValue): string {
  const open = numbersIn(modals, where).length;
  if (open === 0) return "No modal open";
  return open === 1 ? "One modal open" : "Several open, the last one shows";
}

export function state({ modals, running }: Vars): string {
  return running === none ? openIn(modals) : `${openIn(modals)}, while onClose runs`;
}

export function step(action: string, from: Vars): string {
  const { action: verb } = parseAction(action);
  if (verb === "open") return "your code opens a modal";
  if (verb === "close" || verb === "closeAll") {
    return from.running === none ? "a close is asked for" : "onClose closes modals itself";
  }
  if (verb === "finish") return "onClose has run";
  if (verb === "fail") return "onClose throws";
  throw new Error(`${action} is no action of the modals manager model.`);
}
