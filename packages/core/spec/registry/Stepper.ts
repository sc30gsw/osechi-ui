import { stepperLook } from "#/spec/look/Stepper.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { stepperSpec } from "#/spec/Stepper.ts";

export const stepperRows = {
  Stepper: { function: { written: stepperSpec }, look: { written: stepperLook } },
  StepperCompleted: { coveredBy: "Stepper" },
  StepperStep: { coveredBy: "Stepper" },
} as const satisfies RegistryRows;

type Own = typeof stepperRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
