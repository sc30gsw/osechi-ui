import { defineVariables } from "#/src/variables.ts";

export const navLinkVariables = defineVariables("NavLink", {
  "nl-chevron-size": { kind: "length", responsive: false },
  "nl-description-fz": { kind: "length", responsive: false },
  "nl-fz": { kind: "length", responsive: false },
  "nl-padding-x": { kind: "length", responsive: false },
  "nl-padding-y": { kind: "length", responsive: false },
  "nl-radius": { kind: "length", scale: "radius", responsive: false },
  "nl-section-gap": { kind: "length", responsive: false },
});
