import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the delayed hover view";

export const title = "What createDelayedHover does as the pointer comes and goes";

type Vars = { waiting: TlaValue; told: TlaValue; called: TlaValue; live: TlaValue };

const waits: Readonly<Record<string, string>> = {
  none: "Nothing waits",
  open: "An open waits",
  close: "A close waits",
};

const ran: Readonly<Record<string, string>> = {
  none: "neither has run",
  open: "open ran last",
  close: "close ran last",
};

const steps: Readonly<Record<string, string>> = {
  askOpen: "the pointer comes",
  askClose: "the pointer goes",
  delayEnds: "the delay ends",
  switchOpenDelay: "openDelay changes",
  switchCloseDelay: "closeDelay changes",
  leave: "the component leaves the page",
};

export function state({ waiting, told, live }: Vars): string {
  if (live !== true) return "The component is gone, and nothing waits";
  return `${waits[stringIn(waiting, where)]}, ${ran[stringIn(told, where)]}`;
}

export function step(action: string, _: Vars, to: Vars): string {
  const said = steps[action];
  if (said === undefined) throw new Error(`${action} is no action of the delayed hover model.`);
  const called = stringIn(to.called, where);
  return called === "none" ? said : `${said}, and ${called} runs`;
}
