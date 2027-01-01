import { TLA } from "tla";
import {
  indexAskedBy,
  isStepSelectable,
  showsContent,
  stateOfStep,
} from "#/packages/core/src/stepper-states.ts";
import type { StepperMove } from "#/packages/core/src/stepper-states.ts";

type Step = 0 | 1 | 2;
type Index = Step | 3 | 4;

let owner!: "own" | "app";
let linear!: boolean;
let active!: Index;
let count!: 0 | 1 | 2 | 3;
let completed!: boolean;

const allSteps: Step[] = [0, 1, 2];

const shows = (place: Step | "completed") =>
  showsContent(place, active, { count, withCompleted: completed });

const ask = (index: number) => {
  active = index as Index;
};

const refuseTheAsk = () => {
  const before = active;
  ask(active);
  if (active !== before) throw new Error("aRefusalMovesNothing");
};

const isSelectable = (step: Step) =>
  step < count &&
  isStepSelectable({
    state: stateOfStep(step, active),
    stepperTakesPresses: true,
    allowNextStepsSelect: !linear,
    allowStepSelect: undefined,
    allowStepClick: undefined,
  });

const select = (step: Step) => {
  const before = active;
  ask(step);
  if (active !== step || (linear && active >= before)) {
    throw new Error("aPressLeadsToItsStepAndInALinearStepperBackwards");
  }
};

export const press = (step: Step) => {
  if (owner === "own" && isSelectable(step)) select(step);
};

export const take = (step: Step) => {
  if (owner === "app" && isSelectable(step)) select(step);
};

export const refuse = (step: Step) => {
  if (owner === "app" && isSelectable(step)) refuseTheAsk();
};

export const setActive = (index: Index) => ask(index);

const move = (to: StepperMove) => {
  const asked = indexAskedBy(to, active, { count, withCompleted: completed });
  if (count === 0 && to !== "first" && to !== "previous" && asked !== undefined) {
    throw new Error("nothingLeadsToAStepWhereThereIsNone");
  }
  ask(asked ?? active);
};

export const next = () => {
  const before = active;
  const end = completed ? count : count - 1;
  move("next");
  if (active !== (count > 0 && before < end ? before + 1 : before)) {
    throw new Error("nextStopsAtTheEnd");
  }
};

export const previous = () => {
  const before = active;
  move("previous");
  if (active !== (before > 0 ? before - 1 : 0)) throw new Error("previousStopsAtTheFirstStep");
};

export const first = () => {
  move("first");
  if (active !== 0) throw new Error("firstLeadsToTheFirstStep");
};

export const last = () => {
  move("last");
  if (count > 0 && active !== count - 1) throw new Error("lastShowsTheLastStep");
};

export const complete = () => {
  move("complete");
  if (count > 0 && completed && !shows("completed")) throw new Error("completeShowsCompleted");
  if (count > 0 && active !== count) throw new Error("completeLeadsPastTheLastStep");
};

export const refuseNext = () => {
  if (owner === "app") refuseTheAsk();
};

export const refusePrevious = () => {
  if (owner === "app") refuseTheAsk();
};

export const add = () => {
  if (count < 3) count += 1;
};

export const remove = () => {
  if (count > 0) count -= 1;
};

export const switchCompleted = () => {
  completed = !completed;
};

export const oneContentShowsAtMost = () => {
  const shown = allSteps.filter((step) => step < count && shows(step));
  if (active < count) return shown.length === 1 && shown[0] === active && !shows("completed");
  return shown.length === 0 && shows("completed") === completed;
};

export const aLinearStepperIsPressedOnlyBackwards = () =>
  allSteps.every((step) => isSelectable(step) === (step < count && (!linear || step < active)));

export const stepsThatComeAndGoMoveNothing = TLA.always(
  (before: { active: number; count: number }) => before.count === count || before.active === active,
);
