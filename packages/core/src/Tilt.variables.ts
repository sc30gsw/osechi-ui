import { defineVariables } from "#/src/variables.ts";

export const tiltVariables = defineVariables("Tilt", {
  "tilt-duration": { kind: "raw", responsive: false },
  "tilt-max-rotate": { kind: "raw", responsive: false },
  "tilt-perspective": { kind: "length", responsive: false },
  "tilt-radius": { kind: "length", scale: "radius", responsive: false },
  "tilt-x": { kind: "raw", responsive: false },
  "tilt-y": { kind: "raw", responsive: false },
});
