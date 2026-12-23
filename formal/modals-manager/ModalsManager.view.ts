import type { TlaValue } from "#/scripts/formal/tla-value.ts";

type Vars = { modals: TlaValue; running: TlaValue };

export const title = "The open modals of one provider, and the onClose it is running";

function openIn(modals: TlaValue): string {
  const open = typeof modals === "object" && modals !== null ? Object.keys(modals).length : 0;
  if (open === 0) return "No modal open";
  return open === 1 ? "One modal open" : "Several open, the last one shows";
}

export function state({ modals, running }: Vars): string {
  return running === "Null" ? openIn(modals) : `${openIn(modals)}, while onClose runs`;
}

export function step(action: string, from: Vars): string {
  const [verb] = action.split("_");
  if (verb === "open") return "your code opens a modal";
  if (verb === "close" || verb === "closeAll") {
    return from.running === "Null" ? "a close is asked for" : "onClose closes modals itself";
  }
  if (verb === "finish") return "onClose has run";
  if (verb === "fail") return "onClose throws";
  throw new Error(`${action} is no action of the modals manager model.`);
}
