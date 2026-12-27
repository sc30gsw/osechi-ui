import { defineVariables } from "#/src/variables.ts";

export const radioVariables = defineVariables("Radio", {
  "radio-icon-color": { kind: "raw", scale: "color", responsive: false },
  "radio-label-size": { kind: "length", scale: "font-size", responsive: false },
  "radio-radius": { kind: "length", scale: "radius", responsive: false },
  "radio-size": { kind: "length", responsive: false },
});
