import { defineVariables } from "#/src/variables.ts";

export const titleVariables = defineVariables("Title", {
  "title-fw": { kind: "raw", responsive: false },
  "title-lh": { kind: "raw", scale: "line-height", responsive: false },
  "title-fz": { kind: "length", scale: "font-size", responsive: false },
  "title-line-clamp": { kind: "raw", responsive: false },
  "title-text-wrap": { kind: "raw", responsive: false },
});
