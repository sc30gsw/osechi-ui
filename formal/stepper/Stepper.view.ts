import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the stepper view";

export const title = "What one Stepper shows as its active step and its steps change";

type Vars = {
  owner: TlaValue;
  linear: TlaValue;
  active: TlaValue;
  count: TlaValue;
  completed: TlaValue;
};

export function state({ active, count, completed }: Vars): string {
  const at = numberIn(active, where);
  if (at < numberIn(count, where)) return `Step ${at + 1} shows its content`;
  return completed === true ? "Completed shows its content" : "No content shows";
}

const steps: Readonly<Record<string, string>> = {
  press: "the user presses a step",
  take: "the user presses a step, and the app takes it",
  refuse: "the user or a control asks for a step, and the app keeps its own",
  set: "code sets the active step",
  next: "code asks for the next step",
  previous: "code asks for the previous step",
  first: "code asks for the first step",
  last: "code asks for the last step",
  complete: "code asks to complete",
  add: "a step is added",
  remove: "the last step is removed",
  switch: "Completed is added or removed",
};

export function step(action: string): string {
  const [name] = action.split("_");
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the stepper model.`);
  return told;
}
