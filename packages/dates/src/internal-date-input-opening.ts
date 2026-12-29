import type { OpeningRules } from "#/src/internal-picker-input-controller.ts";

export const dateInputOpening = {
  firstLevel: "month",
  reopensOnTheLastPage: true,
} as const satisfies OpeningRules;
