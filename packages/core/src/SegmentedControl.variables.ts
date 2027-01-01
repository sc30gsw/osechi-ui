import { defineVariables } from "#/src/variables.ts";

export const segmentedControlVariables = defineVariables("SegmentedControl", {
  "sc-radius": { kind: "length", scale: "radius", responsive: false },
  "sc-shadow": { kind: "raw", responsive: false },
  "sc-transition-duration": { kind: "raw", responsive: false },
  "sc-transition-timing-function": { kind: "raw", responsive: false },
});
