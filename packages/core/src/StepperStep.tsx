import type { JSX } from "@solidjs/web";
import type { OsechiColor } from "#/src/colors.ts";
import { defaultsOf, type ElementProps, extend, withDefaults, withProps } from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import {
  type StepperFragment,
  type StepperIconPosition,
  type StepperOrientation,
  useStepper,
} from "#/src/stepper-context.ts";
import { DrawnStep, stepperStepOptions, type styles } from "#/src/stepper-drawn-step.tsx";
import { placed } from "#/src/stepper-places.ts";
import type { StepperStepState } from "#/src/stepper-states.ts";
import { stepperStepVariables } from "#/src/StepperStep.variables.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

export type StepperStepProps = ElementProps<
  "button",
  typeof styles,
  {
    /** The content, shown under the steps while this step is active. It is created when the step becomes active and removed after, unless the `Stepper` has `keepMounted`. */
    children?: JSX.Element;
    /** The index the step stands for, its place among the steps unless given. Its content still follows its place. */
    step?: number;
    /** Follows the active step unless given. */
    state?: StepperStepState;
    /** This step's colour in place of the one of the `Stepper`. */
    color?: OsechiColor;
    /** `false` leaves out the icon and the line under it. */
    withIcon?: boolean;
    /** Drawn in place of the number of the step: an element, or a component that is given `step`. */
    icon?: StepperFragment;
    /** Drawn in place of the tick once the step is completed. */
    completedIcon?: StepperFragment;
    /** Drawn in place of `icon` while the step is active. */
    progressIcon?: StepperFragment;
    label?: StepperFragment;
    description?: StepperFragment;
    /** The width and the height of this icon in place of the one of the `Stepper`. */
    iconSize?: VariableProp<typeof stepperStepVariables, "step-icon-size">;
    /** The side of the label this icon is on in place of the one of the `Stepper`. */
    iconPosition?: StepperIconPosition;
    /** `vertical` draws the line under the icon, `horizontal` leaves it out; as the `Stepper` unless given. */
    orientation?: StepperOrientation;
    /** Draws a `Loader` in place of the icon. */
    loading?: boolean;
    /** `false` makes the step take no press. */
    allowStepClick?: boolean;
    /** Whether the user may select the step, in place of what `allowNextStepsSelect` of the `Stepper` gives. */
    allowStepSelect?: boolean;
  }
>;

const defaults = defaultsOf<StepperStepProps>(stepperStepVariables)({ withIcon: true });

const rootVariables = rootVariablesOf(stepperStepVariables, defaults, stepperStepOptions);

export function StepperStep(rawProps: StepperStepProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  useStepper("Stepper.Step");
  return placed("Stepper.Step", {
    draw: (at) => <DrawnStep {...props} at={at} />,
    content: () => props.children,
  });
}

StepperStep.classes = {
  root: stableClass("StepperStep", "root"),
  stepLoader: stableClass("StepperStep", "stepLoader"),
  verticalSeparator: stableClass("StepperStep", "verticalSeparator"),
  stepWrapper: stableClass("StepperStep", "stepWrapper"),
  stepIcon: stableClass("StepperStep", "stepIcon"),
  stepCompletedIcon: stableClass("StepperStep", "stepCompletedIcon"),
  stepIconContent: stableClass("StepperStep", "stepIconContent"),
  stepBody: stableClass("StepperStep", "stepBody"),
  stepLabel: stableClass("StepperStep", "stepLabel"),
  stepDescription: stableClass("StepperStep", "stepDescription"),
};
StepperStep.varsResolver = varsResolverOf(stepperStepVariables, defaults, rootVariables);
StepperStep.extend = extend<StepperStepProps>;
StepperStep.withProps = withProps(StepperStep);
