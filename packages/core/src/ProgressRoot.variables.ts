import { defineVariables } from "#/src/variables.ts";

export const progressRootVariables = defineVariables("ProgressRoot", {
  "progress-radius": { kind: "length", scale: "radius", responsive: false },
  "progress-size": { kind: "length", scale: "progress-size", responsive: false },
  "progress-transition-duration": { kind: "raw", responsive: false },
});
