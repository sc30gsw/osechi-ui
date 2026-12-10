import { defineVariables } from "#/src/variables.ts";

export const closeButtonVariables = defineVariables("CloseButton", {
  "cb-icon-size": { kind: "length", responsive: false },
  "cb-radius": { kind: "length", scale: "radius", responsive: false },
  "cb-size": { kind: "length", scale: "control-height", responsive: false },
});
