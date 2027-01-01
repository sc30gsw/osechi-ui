import { defineVariables } from "#/src/variables.ts";

export const timelineItemVariables = defineVariables("TimelineItem", {
  "tli-radius": { kind: "length", scale: "radius", responsive: false },
  "tli-border-style": { kind: "raw", responsive: false },
  "tli-line": { kind: "raw", responsive: false },
});
