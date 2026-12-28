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
  "packages/core/src/timer-states.ts",
  "packages/core/src/tooltip-group-states.ts",
  "packages/core/src/tooltip-states.ts",
  "packages/core/src/transition-states.ts",
  "packages/core/src/transition-stop.ts",
  "packages/core/src/tree-drag-states.ts",
  "packages/core/src/tree-key-states.ts",
  "packages/core/src/tree-load-states.ts",
  "packages/core/src/tree-move-states.ts",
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
  "packages/primitives/src/internal-hold-repeat-decisions.ts",
  "packages/primitives/src/internal-long-press-decisions.ts",
  "packages/primitives/src/internal-mask-decisions.ts",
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
