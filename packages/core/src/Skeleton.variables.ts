import { defineVariables } from "#/src/variables.ts";

export const skeletonVariables = defineVariables("Skeleton", {
  "skeleton-height": { kind: "length", responsive: false },
  "skeleton-width": { kind: "length", responsive: false },
  "skeleton-radius": { kind: "length", scale: "radius", responsive: false },
});
