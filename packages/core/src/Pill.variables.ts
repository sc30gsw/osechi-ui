import { defineVariables } from "#/src/variables.ts";

export const pillVariables = defineVariables("Pill", {
  "pill-fz": { kind: "length", responsive: false },
  "pill-height": { kind: "length", responsive: false },
  "pill-radius": { kind: "length", scale: "radius", responsive: false },
});
