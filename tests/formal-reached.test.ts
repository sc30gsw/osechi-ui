import { expect, test } from "vite-plus/test";
import { reachedIn, unlikeTheChart } from "#/scripts/formal/reached.ts";
import { parseStateGraph } from "#/scripts/formal/state-graph.ts";

const model = "formal/light/Light.tla.ts";

test("a model is refused when it reaches other starts, states or steps than its chart gives, and passes when they are the same", () => {
  const reached = { starts: 1, states: 2, steps: 3 };

  expect(unlikeTheChart(model, reached, { ...reached })).toBeUndefined();
  for (const other of [{ starts: 2 }, { states: 3 }, { steps: 4 }]) {
    expect(unlikeTheChart(model, reached, { ...reached, ...other })).toContain(
      `${model} reaches {"starts":1,"states":2,"steps":3}`,
    );
  }
});

test("the starts, the states and the steps of a graph are counted apart", () => {
  const graph = parseStateGraph(
    [
      '1 [label="/\\\\ light = 1",style = filled]',
      '2 [label="/\\\\ light = 2"]',
      '1 -> 2 [label="turn"]',
      '2 -> 1 [label="turn"]',
      '2 -> 2 [label="stay"]',
    ].join("\n"),
  );

  expect(reachedIn(graph)).toEqual({ starts: 1, states: 2, steps: 3 });
});
