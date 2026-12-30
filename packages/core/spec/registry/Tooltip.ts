import { tooltipLook } from "#/spec/look/Tooltip.ts";
import { tooltipFloatingLook } from "#/spec/look/TooltipFloating.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { tooltipSpec } from "#/spec/Tooltip.ts";
import { tooltipFloatingSpec } from "#/spec/TooltipFloating.ts";

export const tooltipRows = {
  Tooltip: {
    function: { written: tooltipSpec },
    look: { written: tooltipLook },
  },
  TooltipFloating: {
    function: { written: tooltipFloatingSpec },
    look: { written: tooltipFloatingLook },
  },
  TooltipGroup: { coveredBy: "Tooltip" },
} as const satisfies RegistryRows;

type Own = typeof tooltipRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
