import { defineVariables } from "#/src/variables.ts";

export const meterVariables = defineVariables("Meter", {
  "meter-radius": { kind: "length", scale: "radius", responsive: false },
  "meter-share": { kind: "raw", responsive: false },
  "meter-size": { kind: "length", scale: "progress-size", responsive: false },
  "meter-transition-duration": { kind: "raw", responsive: false },
});
