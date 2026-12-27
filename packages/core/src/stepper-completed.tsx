import type { JSX } from "@solidjs/web";
import { useStepper } from "#/src/stepper-context.ts";
import { placed } from "#/src/stepper-places.ts";

/** @public */
export type StepperCompletedProps = {
  /** Shown in place of a step's content once the active index lies after the last step. */
  children?: JSX.Element;
};

/** @public */
export function StepperCompleted(props: StepperCompletedProps): JSX.Element {
  useStepper("Stepper.Completed");
  return placed("Stepper.Completed", { content: () => props.children });
}
