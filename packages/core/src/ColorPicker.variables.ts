import { defineVariables } from "#/src/variables.ts";

export const colorPickerVariables = defineVariables("ColorPicker", {
  "cp-body-spacing": { kind: "length", responsive: false },
  "cp-preview-size": { kind: "length", responsive: false },
  "cp-radius": { kind: "length", scale: "radius", responsive: false },
  "cp-saturation-height": { kind: "length", responsive: false },
  "cp-swatch-size": { kind: "length", responsive: false },
  "cp-thumb-size": { kind: "length", responsive: false },
  "cp-width": { kind: "length", responsive: false },
});
