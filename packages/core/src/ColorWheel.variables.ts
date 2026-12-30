import { defineVariables } from "#/src/variables.ts";

export const colorWheelVariables = defineVariables("ColorWheel", {
  "cw-size": { kind: "length", responsive: false },
  "cw-thickness": { kind: "length", responsive: false },
  "cw-thumb-size": { kind: "length", responsive: false },
  "cw-ring-background": { kind: "raw", responsive: false },
});
