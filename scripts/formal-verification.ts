import { matchesGlob } from "node:path";

import { formalSkillPrefix } from "#/scripts/verification-skills.ts";

export const modelFilePatterns = ["**/*.tla", "**/*.cfg"] as const;
const formalSkillFiles = `.agents/skills/${formalSkillPrefix}*/**`;

export function isModelFile(path: string): boolean {
  return modelFilePatterns.some((pattern) => matchesGlob(path, pattern));
}

export function isFormalVerificationFile(path: string): boolean {
  return isModelFile(path) || matchesGlob(path, formalSkillFiles);
}

export const formalModels = {
  accordion: "formal/accordion/Accordion.tla",
  buttonStates: "formal/button-states/ButtonStates.tla",
  inputStates: "formal/input-states/InputStates.tla",
  modal: "formal/modal/Modal.tla",
  modalStack: "formal/modal-stack/ModalStack.tla",
  transitionStop: "formal/transition-stop/TransitionStop.tla",
  validationTiming: "formal/validation-timing/ValidationTiming.tla",
  seam: "formal/seam/Seam.tla",
  colorScheme: "formal/color-scheme/ColorScheme.tla",
  nestedScheme: "formal/color-scheme/NestedScheme.tla",
  trapStack: "formal/focus/TrapStack.tla",
  bringBack: "formal/focus/BringBack.tla",
  focusReturn: "formal/focus/FocusReturn.tla",
  rovingList: "formal/tabs/RovingList.tla",
  stepOver: "formal/tabs/StepOver.tla",
  controlledTabs: "formal/tabs/ControlledTabs.tla",
  rovingSpec: "formal/tabs/RovingSpec.tla",
} as const;

export type FormalModel = (typeof formalModels)[keyof typeof formalModels];

export const kernelModules = [
  "packages/core/src/accordion-request.ts",
  "packages/core/src/button-states.ts",
  "packages/core/src/color-scheme-states.ts",
  "packages/core/src/input-states.ts",
  "packages/core/src/modal-stack.ts",
  "packages/core/src/modal-states.ts",
  "packages/core/src/roving-step.ts",
  "packages/core/src/seam-states.ts",
  "packages/core/src/tabs-request.ts",
  "packages/core/src/transition-stop.ts",
  "packages/form/src/internal-timing.ts",
  "packages/primitives/src/internal-focus-decisions.ts",
] as const;

export const kernelReplays = ["tests/support/formal-successors.ts"] as const;
