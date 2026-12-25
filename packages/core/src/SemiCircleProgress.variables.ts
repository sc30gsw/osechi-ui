import { defineVariables } from "#/src/variables.ts";

export const semiCircleProgressVariables = defineVariables("SemiCircleProgress", {
  "scp-filled-segment-color": { kind: "raw", scale: "color", responsive: false },
  "scp-empty-segment-color": { kind: "raw", scale: "color", responsive: false },
  "scp-rotation": { kind: "raw", responsive: false },
  "scp-transition-duration": { kind: "raw", responsive: false },
  "scp-thickness": { kind: "length", responsive: false },
});
