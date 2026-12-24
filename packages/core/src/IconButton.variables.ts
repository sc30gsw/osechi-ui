import { defineVariables } from "#/src/variables.ts";

export const iconButtonVariables = defineVariables("IconButton", {
  "ai-radius": { kind: "length", scale: "radius", responsive: false },
  "ai-size": { kind: "length", scale: "control-height", responsive: false },
});
