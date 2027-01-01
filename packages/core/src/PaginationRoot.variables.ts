import { defineVariables } from "#/src/variables.ts";

export const paginationRootVariables = defineVariables("PaginationRoot", {
  "pagination-control-radius": { kind: "length", scale: "radius", responsive: false },
  "pagination-control-size": { kind: "length", responsive: false },
});
