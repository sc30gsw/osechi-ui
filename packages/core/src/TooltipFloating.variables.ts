import { defineVariables } from "#/src/variables.ts";

export const tooltipFloatingVariables = defineVariables("TooltipFloating", {
  "tooltip-radius": { kind: "length", scale: "radius", responsive: false },
});
