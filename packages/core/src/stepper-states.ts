export type StepperStepState = "stepInactive" | "stepProgress" | "stepCompleted";

export type StepperSteps = { readonly count: number; readonly withCompleted: boolean };

export type StepperMove = "next" | "previous" | "first" | "last" | "complete";

export function indexAskedBy(
  move: StepperMove,
  active: number,
  { count, withCompleted }: StepperSteps,
): number | undefined {
  if (move === "first") return 0;
  if (move === "previous") return active > 0 ? active - 1 : undefined;
  if (count === 0) return undefined;
  if (move === "last") return count - 1;
  if (move === "complete") return count;
  return active < (withCompleted ? count : count - 1) ? active + 1 : undefined;
}

export function stateOfStep(step: number, active: number): StepperStepState {
  if (step === active) return "stepProgress";
  return step < active ? "stepCompleted" : "stepInactive";
}

export function isStepSelectable(step: {
  readonly state: StepperStepState;
  readonly stepperTakesPresses: boolean;
  readonly allowNextStepsSelect: boolean;
  readonly allowStepSelect: boolean | undefined;
  readonly allowStepClick: boolean | undefined;
}): boolean {
  if (!step.stepperTakesPresses || step.allowStepClick === false) return false;
  return step.allowStepSelect ?? (step.state === "stepCompleted" || step.allowNextStepsSelect);
}

export function showsContent(
  place: number | "completed",
  active: number,
  { count, withCompleted }: StepperSteps,
): boolean {
  const pastTheSteps = active > count - 1;
  return place === "completed" ? withCompleted && pastTheSteps : place === active;
}
