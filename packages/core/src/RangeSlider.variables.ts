import { defineVariables } from "#/src/variables.ts";

export const rangeSliderVariables = defineVariables("RangeSlider", {
  "slider-radius": { kind: "length", scale: "radius", responsive: false },
  "slider-size": { kind: "length", responsive: false },
  "slider-thumb-size": { kind: "length", responsive: false },
});
