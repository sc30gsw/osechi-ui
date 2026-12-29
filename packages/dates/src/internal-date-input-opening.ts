import type { OpeningRules } from "#/src/internal-picker-input-controller.ts";

export const dateInputOpening = {
  firstLevel: "month",
  keepsThePage: true,
} as const satisfies OpeningRules;
