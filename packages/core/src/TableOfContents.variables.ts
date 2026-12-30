import { defineVariables } from "#/src/variables.ts";

export const tableOfContentsVariables = defineVariables("TableOfContents", {
  "toc-depth-offset": { kind: "length", responsive: false },
  "toc-radius": { kind: "length", scale: "radius", responsive: false },
  "toc-size": { kind: "length", responsive: false },
});
