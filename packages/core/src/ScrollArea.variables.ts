import { defineVariables } from "#/src/variables.ts";

export const scrollAreaVariables = defineVariables("ScrollArea", {
  "scrollarea-scrollbar-size": { kind: "length", responsive: false },
  "scrollarea-fade-size": { kind: "length", responsive: false },
  "scrollarea-over-scroll-behavior": { kind: "raw", responsive: false },
});
