import { defineVariables } from "#/src/variables.ts";

export const inputVariables = defineVariables("Input", {
  "input-fz": { kind: "length", scale: "font-size", responsive: false },
  "input-height": { kind: "length", scale: "control-height", responsive: false },
  "input-left-section-pointer-events": { kind: "raw", responsive: false },
  "input-left-section-width": { kind: "length", responsive: false },
  "input-radius": { kind: "length", scale: "radius", responsive: false },
  "input-right-section-pointer-events": { kind: "raw", responsive: false },
  "input-right-section-width": { kind: "length", responsive: false },
});
