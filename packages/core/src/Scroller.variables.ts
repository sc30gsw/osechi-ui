import { defineVariables } from "#/src/variables.ts";

export const scrollerVariables = defineVariables("Scroller", {
  "scroller-control-size": { kind: "length", responsive: false },
  "scroller-background-color": { kind: "raw", scale: "color", responsive: false },
});
