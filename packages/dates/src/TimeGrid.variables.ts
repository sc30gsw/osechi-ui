import { defineVariables } from "@osechi/core/authoring";

export const timeGridVariables = defineVariables("TimeGrid", {
  "time-grid-fz": { kind: "length", scale: "font-size", responsive: false },
  "time-grid-radius": { kind: "length", scale: "radius", responsive: false },
});
