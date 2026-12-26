import { defineVariables } from "#/src/variables.ts";

export const checkboxIndicatorVariables = defineVariables("CheckboxIndicator", {
  "checkbox-indicator-icon-color": { kind: "raw", scale: "color", responsive: false },
  "checkbox-indicator-radius": { kind: "length", scale: "radius", responsive: false },
  "checkbox-indicator-size": { kind: "length", responsive: false },
});
