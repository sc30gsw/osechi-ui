import { defineVariables } from "#/src/variables.ts";

export const checkboxVariables = defineVariables("Checkbox", {
  "checkbox-icon-color": { kind: "raw", scale: "color", responsive: false },
  "checkbox-label-size": { kind: "length", scale: "font-size", responsive: false },
  "checkbox-radius": { kind: "length", scale: "radius", responsive: false },
  "checkbox-size": { kind: "length", responsive: false },
});
