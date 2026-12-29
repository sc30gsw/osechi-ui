import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the stepper view";

export const title = "What one Stepper shows as its active step and its steps change";

type Vars = {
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
  press: "you press a step",
  take: "you press a step, and the app takes it",
  refuse: "you press a step, and the app keeps its own",
  setActive: "code sets the active step",
  next: "code asks for the step after this one",
  previous: "code asks for the step before this one",
  first: "code asks for step 1",
  last: "code asks for the final step",
  complete: "code asks to go past every step",
  refuseNext: "code asks for the step after this one, and the app keeps its own",
  refusePrevious: "code asks for the step before this one, and the app keeps its own",
  add: "one more step comes",
  remove: "the final step goes",
  switchCompleted: "Completed is added or removed",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
