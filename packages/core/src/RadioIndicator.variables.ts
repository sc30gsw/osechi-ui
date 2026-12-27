import { defineVariables } from "#/src/variables.ts";

export const radioIndicatorVariables = defineVariables("RadioIndicator", {
  "radio-indicator-icon-color": { kind: "raw", scale: "color", responsive: false },
  "radio-indicator-radius": { kind: "length", scale: "radius", responsive: false },
  "radio-indicator-size": { kind: "length", responsive: false },
});
