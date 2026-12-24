import { defineVariables } from "#/src/variables.ts";

export const paperVariables = defineVariables("Paper", {
  "paper-radius": { kind: "length", scale: "radius", responsive: false },
  "paper-shadow": { kind: "raw", scale: "shadow", responsive: false },
});
