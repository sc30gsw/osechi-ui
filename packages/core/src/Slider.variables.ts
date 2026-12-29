import { defineVariables } from "#/src/variables.ts";

export const sliderVariables = defineVariables("Slider", {
  "slider-radius": { kind: "length", scale: "radius", responsive: false },
  "slider-size": { kind: "length", responsive: false },
  "slider-thumb-size": { kind: "length", responsive: false },
});
