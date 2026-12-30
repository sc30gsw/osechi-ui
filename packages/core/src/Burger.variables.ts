import { defineVariables } from "#/src/variables.ts";

export const burgerVariables = defineVariables("Burger", {
  "burger-color": { kind: "raw", scale: "color", responsive: false },
  "burger-line-size": { kind: "length", responsive: false },
  "burger-size": { kind: "length", responsive: false },
  "burger-transition-duration": { kind: "raw", responsive: false },
  "burger-transition-timing-function": { kind: "raw", responsive: false },
});
