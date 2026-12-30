import { expect, test } from "vite-plus/test";
import { unlikeTheChart } from "#/scripts/formal/reached.ts";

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
