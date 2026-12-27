import type { JSX } from "@solidjs/web";
import { type Accessor, createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { OsechiColor } from "#/src/colors.ts";

/** @public */
export type StepperFragment = JSX.Element | ((props: { readonly step: number }) => JSX.Element);

export type StepperOrientation = "horizontal" | "vertical";

export type StepperIconPosition = "left" | "right";

export type StepperLabelPosition = "right" | "bottom";

export const stepperStepParts = [
  "step",
  "stepLoader",
  "verticalSeparator",
  "stepWrapper",
  "stepIcon",
  "stepCompletedIcon",
  "stepIconContent",
  "stepBody",
  "stepLabel",
  "stepDescription",
] as const;

export type StepperStepPart = (typeof stepperStepParts)[number];

type StepperContextValue = {
  readonly active: Accessor<number>;
  readonly allowNextStepsSelect: Accessor<boolean>;
  readonly autoContrast: Accessor<boolean | undefined>;
  readonly carried: Carrier<StepperStepPart>;
  readonly color: Accessor<OsechiColor | undefined>;
  readonly completedIcon: Accessor<StepperFragment>;
  readonly icon: Accessor<StepperFragment>;
  readonly iconPosition: Accessor<StepperIconPosition>;
  readonly labelPosition: Accessor<StepperLabelPosition | undefined>;
  readonly orientation: Accessor<StepperOrientation>;
  readonly progressIcon: Accessor<StepperFragment>;
  readonly select: (step: number) => void;
  readonly takesPresses: Accessor<boolean>;
};

export const StepperContext = createContext<StepperContextValue | null>(null);

export function useStepper(part: string): StepperContextValue {
  const context = useContext(StepperContext);
  if (context === null) throw new Error(`${part} must be rendered inside Stepper.`);
  return context;
}
