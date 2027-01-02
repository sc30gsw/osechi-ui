import { recordIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the Popover group view";

export const title = "Three Popovers in one Popover.Group, two of them held by an app that refuses";

type GroupVars = { opened: TlaValue; disabled: TlaValue; current: TlaValue };

export function state({ opened, disabled, current }: GroupVars): string {
  const off = stringIn(disabled, where);
  const shown = Object.entries(recordIn(opened, where)).filter(
    ([member, isOpened]) => isOpened === true && member !== off,
  ).length;
  if (shown === 0) return "None open";
  if (stringIn(current, where) === "none") return "Open, but none that the group would close";
  return shown === 1 ? "One open" : "One open beside those whose app refused to close";
}

const steps: Readonly<Record<string, string>> = {
  opens: "a Popover opens",
  closes: "a Popover closes",
  appDisables: "the app disables a Popover",
  appEnables: "the app enables it again",
};

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the Popover group model.`);
  return told;
}
