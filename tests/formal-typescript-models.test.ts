import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { besideModel } from "#/scripts/formal/chart.ts";
import { checkedGraph } from "#/scripts/formal/tlc.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const models = trackedFiles().filter((file) => /^formal\/.+\.tla\.ts$/.test(file));

test.each(models)(
  "%s holds every rule, and reaches the starts, the states and the steps that its .chart.ts gives",
  { tags: ["rule:tla-model-specification"], timeout: 180_000 },
  async (model) => {
    const { reached } = await import(
      pathToFileURL(join(repositoryRoot, besideModel(model, ".chart.ts"))).href
    );
    const { states, edges } = await checkedGraph(model);
    expect({
      starts: [...states.values()].filter(({ initial }) => initial).length,
      states: states.size,
      steps: edges.length,
    }).toEqual(reached);
  },
);
