import { basename } from "node:path";

export type DrawingModule = {
  readonly component: string;
  readonly module: string;
  readonly draws: string;
  readonly reason: string;
};

export const drawingModules: readonly DrawingModule[] = [
  {
    file: "packages/core/src/StepperStep.tsx",
    module: "stepper-drawn-step",
    draws: "DrawnStep",
    reason:
      "a Stepper.Step only stands for a step, which its Stepper draws in a row once it knows the step's place",
  },
].map(({ file, ...drawing }) => ({ component: basename(file, ".tsx"), ...drawing }));

export function drawingFileOf(component: string): string {
  return drawingModules.find((drawing) => drawing.component === component)?.module ?? component;
}

export function componentDrawnIn(module: string): string {
  return drawingModules.find((drawing) => drawing.module === module)?.component ?? module;
}
