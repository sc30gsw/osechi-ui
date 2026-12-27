import { matchesGlob } from "node:path";

import { formalSkillPrefix } from "#/scripts/skill-prefixes.ts";

export { formalModels, type FormalModel } from "#/scripts/formal-models.ts";

export const modelFilePatterns = ["**/*.tla", "**/*.cfg"] as const;
const formalSkillFiles = `.agents/skills/${formalSkillPrefix}*/**`;

export function isModelFile(path: string): boolean {
  return modelFilePatterns.some((pattern) => matchesGlob(path, pattern));
}

export function isFormalVerificationFile(path: string): boolean {
  return isModelFile(path) || matchesGlob(path, formalSkillFiles);
}

export const kernelModules = [
  "packages/carousel/src/internal-carousel-states.ts",
  "packages/core/src/accordion-request.ts",
  "packages/core/src/button-states.ts",
  "packages/core/src/collapse-states.ts",
  "packages/core/src/color-scheme-states.ts",
  "packages/core/src/combobox-states.ts",
  "packages/core/src/delayed-hover-states.ts",
  "packages/core/src/direction-states.ts",
  "packages/core/src/group-values-states.ts",
  "packages/core/src/held-text-states.ts",
  "packages/core/src/input-states.ts",
  "packages/core/src/modal-stack.ts",
  "packages/core/src/modal-states.ts",
  "packages/core/src/native-select-states.ts",
  "packages/core/src/pin-input-states.ts",
  "packages/core/src/popover-states.ts",
  "packages/core/src/radio-group-states.ts",
  "packages/core/src/roving-step.ts",
  "packages/core/src/scroll-area-states.ts",
  "packages/core/src/seam-states.ts",
  "packages/core/src/tabs-request.ts",
  "packages/core/src/transition-states.ts",
  "packages/core/src/transition-stop.ts",
  "packages/dates/src/internal-selection.ts",
  "packages/dropzone/src/internal-drag-targets.ts",
  "packages/dropzone/src/internal-dropzone-states.ts",
  "packages/form/src/internal-lists.ts",
  "packages/form/src/internal-timing.ts",
  "packages/modals/src/internal-order.ts",
  "packages/primitives/src/internal-clipboard-decisions.ts",
  "packages/primitives/src/internal-countdown-decisions.ts",
  "packages/primitives/src/internal-drag-decisions.ts",
  "packages/primitives/src/internal-floating-window-decisions.ts",
  "packages/primitives/src/internal-focus-decisions.ts",
  "packages/primitives/src/internal-focus-within-decisions.ts",
  "packages/primitives/src/internal-mask-decisions.ts",
  "packages/primitives/src/internal-long-press-decisions.ts",
  "packages/primitives/src/internal-pace-decisions.ts",
  "packages/primitives/src/internal-press-decisions.ts",
  "packages/primitives/src/internal-roving-decisions.ts",
  "packages/primitives/src/internal-scroll-decisions.ts",
  "packages/primitives/src/internal-scroll-into-view-decisions.ts",
  "packages/primitives/src/internal-scroller-decisions.ts",
  "packages/primitives/src/internal-scrub-decisions.ts",
  "packages/primitives/src/internal-splitter-decisions.ts",
  "packages/primitives/src/internal-storage-decisions.ts",
  "packages/primitives/src/internal-timer-decisions.ts",
] as const;

export const kernelReplays = [
  "tests/support/formal-carousel-successors.ts",
  "tests/support/formal-successors.ts",
  "tests/support/formal-clipboard-successors.ts",
  "tests/support/formal-combobox-successors.ts",
  "tests/support/formal-moves-successors.ts",
  "tests/support/formal-countdown-successors.ts",
  "tests/support/formal-delayed-hover-successors.ts",
  "tests/support/formal-direction-successors.ts",
  "tests/support/formal-group-values-successors.ts",
  "tests/support/formal-mask-successors.ts",
  "tests/support/formal-dates-selection-successors.ts",
  "tests/support/formal-dropzone-full-screen-successors.ts",
  "tests/support/formal-dropzone-successors.ts",
  "tests/support/formal-scroll-to-successors.ts",
  "tests/support/formal-modals-manager-successors.ts",
  "tests/support/formal-popover-successors.ts",
  "tests/support/formal-scroll-area-successors.ts",
  "tests/support/formal-held-text-successors.ts",
  "tests/support/formal-native-select-successors.ts",
  "tests/support/formal-pin-input-successors.ts",
  "tests/support/formal-press-drag-successors.ts",
  "tests/support/formal-pace-successors.ts",
  "tests/support/formal-radio-group-successors.ts",
  "tests/support/formal-roving-index-successors.ts",
  "tests/support/formal-scrub-successors.ts",
  "tests/support/formal-splitter-successors.ts",
  "tests/support/formal-storage-successors.ts",
  "tests/support/formal-transition-successors.ts",
  "tests/support/formal-timers-successors.ts",
] as const;
