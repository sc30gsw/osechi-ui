import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the delayed hover view";

export const title = "What createDelayedHover does as the pointer comes and goes";

type Vars = { waiting: TlaValue; called: TlaValue; live: TlaValue };

const waits: Readonly<Record<string, string>> = {
  none: "Nothing waits",
  open: "An open waits",
  close: "A close waits",
};

const steps: Readonly<Record<string, string | null>> = {
  askOpen: "the pointer comes",
  askClose: "the pointer goes",
  delayEnds: "the delay ends",
  dropWhatWaits: "clearTimeouts is called",
  switchOpenDelay: null,
  switchCloseDelay: null,
  leave: "the component is removed",
};

export function state({ waiting, live }: Vars): string {
  if (live !== true) return "The component is gone, and nothing waits";
  return waits[stringIn(waiting, where)] ?? "";
}

export function step(action: string, _: Vars, to: Vars): string | null {
  const said = steps[action];
  if (said === undefined) throw new Error(`${action} is no action of the delayed hover model.`);
  if (said === null) return null;
  const called = stringIn(to.called, where);
  return called === "none" ? said : `${said}, and ${called} runs`;
}
