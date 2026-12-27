import { defineVariables } from "#/src/variables.ts";

export const stepperVariables = defineVariables("Stepper", {
  "stepper-content-padding": { kind: "length", scale: "spacing", responsive: false },
  "stepper-icon-size": { kind: "length", responsive: false },
  "stepper-radius": { kind: "length", scale: "radius", responsive: false },
});
