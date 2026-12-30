import { expect, test } from "vite-plus/test";
import { reachedIn, reachedOf } from "#/scripts/formal/reached.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { trackedFiles } from "#/tests/support/workspace.ts";

const models = trackedFiles().filter((file) => /^formal\/.+\.tla\.ts$/.test(file));

test.each(models)(
  "%s holds every rule, and reaches the starts, the states and the steps that its .chart.ts gives",
  { tags: ["rule:tla-model-specification"], timeout: 180_000 },
  async (model) => {
    expect(reachedIn(await checkedGraph(model))).toEqual(await reachedOf(model));
  },
);
