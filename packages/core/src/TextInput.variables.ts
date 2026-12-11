import { defineVariables } from "#/src/variables.ts";

export const textInputVariables = defineVariables("TextInput", {
  "input-description-size": { kind: "length", scale: "font-size", responsive: false },
  "input-error-size": { kind: "length", scale: "font-size", responsive: false },
  "input-fz": { kind: "length", scale: "font-size", responsive: false },
  "input-height": { kind: "length", scale: "control-height", responsive: false },
  "input-label-size": { kind: "length", scale: "font-size", responsive: false },
  "input-left-section-pointer-events": { kind: "raw", responsive: false },
  "input-left-section-width": { kind: "length", responsive: false },
  "input-margin-bottom": { kind: "length", responsive: false },
  "input-margin-top": { kind: "length", responsive: false },
  "input-padding-y": { kind: "length", responsive: false },
  "input-radius": { kind: "length", scale: "radius", responsive: false },
  "input-right-section-pointer-events": { kind: "raw", responsive: false },
  "input-right-section-width": { kind: "length", responsive: false },
  "input-success-size": { kind: "length", scale: "font-size", responsive: false },
});
