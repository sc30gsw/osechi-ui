import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import type * as StyleProps from "#/src/style-props.ts";
import { defineVariables, isVariables } from "#/src/variables.ts";
import { dist } from "#/tests/built-library.ts";

test("of what a module of variables exports, only what defineVariables gives is a component's variables", () => {
  const variables = defineVariables("Tile", { "tile-size": { kind: "raw", responsive: false } });

  expect(isVariables(variables)).toBe(true);
  for (const other of [null, undefined, "component rows", { component: "Tile" }, { rows: {} }]) {
    expect(isVariables(other)).toBe(false);
  }
});

test("a variable holds the text an app wrote, for a word that CSS takes for a keyword too", async () => {
  const { resolveVariables } = (await import(join(dist, "style-props.js"))) as typeof StyleProps;
  const variables = defineVariables("Tile", { "tile-size": { kind: "raw", responsive: false } });
  const given = (value: string) =>
    Object.values(
      resolveVariables(variables, { "tile-size": value }, undefined, () => false, {}).properties,
    );

  for (const written of ["-moz-initial", "initial", "revert-layer", "auto"]) {
    expect(given(written)).toEqual([written]);
  }
});
