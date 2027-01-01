import { defineVariables } from "#/src/variables.ts";

export const timelineVariables = defineVariables("Timeline", {
  "tl-bullet-size": { kind: "length", responsive: false },
  "tl-line-width": { kind: "length", responsive: false },
  "tl-radius": { kind: "length", scale: "radius", responsive: false },
});
