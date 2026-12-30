import { defineVariables } from "#/src/variables.ts";

export const personaVariables = defineVariables("Persona", {
  "persona-gap": { kind: "length", responsive: false },
  "persona-presence-size": { kind: "length", responsive: false },
  "persona-primary-fz": { kind: "length", scale: "font-size", responsive: false },
  "persona-secondary-fz": { kind: "length", scale: "font-size", responsive: false },
  "persona-radius": { kind: "length", scale: "radius", responsive: false },
});
