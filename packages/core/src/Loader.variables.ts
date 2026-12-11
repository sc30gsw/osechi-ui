import { defineVariables } from "#/src/variables.ts";

export const loaderVariables = defineVariables("Loader", {
  "loader-size": { kind: "length", scale: "loader-size", responsive: false },
  "loader-color": { kind: "raw", scale: "color", responsive: false },
});
