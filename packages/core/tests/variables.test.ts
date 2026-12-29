import { expect, test } from "vite-plus/test";
import { defineVariables, isVariables } from "#/src/variables.ts";

test("of what a module of variables exports, only what defineVariables gives is a component's variables", () => {
  const variables = defineVariables("Tile", { "tile-size": { kind: "raw", responsive: false } });

  expect(isVariables(variables)).toBe(true);
  for (const other of [null, undefined, "component rows", { component: "Tile" }, { rows: {} }]) {
    expect(isVariables(other)).toBe(false);
  }
});
