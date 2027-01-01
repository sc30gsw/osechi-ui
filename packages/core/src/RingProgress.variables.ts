import { defineVariables } from "#/src/variables.ts";

export const ringProgressVariables = defineVariables("RingProgress", {
  "rp-label-offset": { kind: "length", responsive: false },
  "rp-root-color": { kind: "raw", scale: "color", responsive: false },
  "rp-size": { kind: "length", responsive: false },
  "rp-start-angle": { kind: "raw", responsive: false },
  "rp-transition-duration": { kind: "raw", responsive: false },
});
