import { defineVariables } from "#/src/variables.ts";

export const accordionVariables = defineVariables("Accordion", {
  "accordion-chevron-size": { kind: "length", responsive: false },
  "accordion-radius": { kind: "length", scale: "radius", responsive: false },
  "accordion-transition-duration": { kind: "raw", responsive: false },
});
