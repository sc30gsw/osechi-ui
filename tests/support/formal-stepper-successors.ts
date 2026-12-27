import {
  indexAskedBy,
  isStepSelectable,
  showsContent,
  stateOfStep,
  type StepperMove,
} from "#/packages/core/src/stepper-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { booleanIn, numberIn, stringIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "Stepper";
const mostSteps = 3;
const moves: readonly StepperMove[] = ["next", "previous", "first", "last", "complete"];

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index);

export function stepperSuccessors(
  vars: Vars,
  selectable: typeof isStepSelectable = isStepSelectable,
): Successor[] {
  const owner = stringIn(vars.owner, where);
  const linear = booleanIn(vars.linear, where);
  const active = numberIn(vars.active, where);
  const count = numberIn(vars.count, where);
  const completed = booleanIn(vars.completed, where);
  const become = (label: string, change: Vars): Successor => ({
    label,
    to: { ...vars, ...change },
  });
  const pressed = upTo(count).filter((step) =>
    selectable({
      state: stateOfStep(step, active),
      stepperTakesPresses: true,
      allowNextStepsSelect: !linear,
      allowStepSelect: undefined,
      allowStepClick: undefined,
    }),
  );
  return [
    ...pressed.flatMap((step) =>
      owner === "own"
        ? [become(`press_${step}`, { active: step })]
        : [become(`take_${step}`, { active: step }), become(`refuse_${step}`, {})],
    ),
    ...upTo(mostSteps + 2).map((index) => become(`set_${index}`, { active: index })),
    ...moves.map((move) =>
      become(move, {
        active: indexAskedBy(move, active, { count, withCompleted: completed }) ?? active,
      }),
    ),
    ...(owner === "app" ? [become("refuse_next", {}), become("refuse_previous", {})] : []),
    ...(count < mostSteps ? [become("add", { count: count + 1 })] : []),
    ...(count > 0 ? [become("remove", { count: count - 1 })] : []),
    become("switch", { completed: !completed }),
  ];
}

export function contentShownIn(vars: Vars): (number | "completed")[] {
  const count = numberIn(vars.count, where);
  const steps = { count, withCompleted: booleanIn(vars.completed, where) };
  const active = numberIn(vars.active, where);
  return [...upTo(count), "completed" as const].filter((place) =>
    showsContent(place, active, steps),
  );
}
