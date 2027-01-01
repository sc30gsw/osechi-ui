import { spawnSync } from "node:child_process";
import { globSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import {
  besideModel,
  type ChartSetup,
  checkedChart,
  modelOfChart,
} from "#/scripts/formal/chart.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const counter = [
  "let limit!: 2 | 3;",
  "let count = 0;",
  "export const up = () => { if (count < limit) count += 1; };",
  "export const belowFour = () => count < 4;",
  "",
].join("\n");
const model = "formal/Counter.tla.ts";

async function chartOf(setup: ChartSetup): Promise<string> {
  let source = "";
  await inTemporaryTree({ "package.json": '{"type":"module"}', [model]: counter }, async (root) => {
    source = await checkedChart(model, setup, root);
  });
  return source;
}

function run(command: string, args: readonly string[], cwd: string) {
  return spawnSync(command, args, { cwd, encoding: "utf8" });
}

test("the chart's source is the model, held to the setup the chart draws", async () => {
  expect(await chartOf({ limit: 3, count: 0 })).toBe(
    `${counter}\nif (limit !== 3 || count !== 0) process.exit();\n`,
  );
});

const chartSetups = globSync("formal/**/*.chart.ts", { cwd: repositoryRoot });

test("the formal models have chart setups to check", () => {
  expect(chartSetups.length).toBeGreaterThanOrEqual(3);
});

test.each(chartSetups)(
  "the setup in %s is a state its model starts in",
  async (file) => {
    const loaded: { setup: ChartSetup } = await import(
      pathToFileURL(join(repositoryRoot, file)).href
    );
    await checkedChart(modelOfChart(file), loaded.setup);
  },
  60_000,
);

test("checking a chart writes nothing beside the models, where other checks read every file", async () => {
  const models = () => readdirSync(join(repositoryRoot, "formal/press-drag"));
  const before = models();

  const checked = checkedChart("formal/press-drag/HoldRepeat.tla.ts", { repeats: true });

  expect(models()).toEqual(before);
  await checked;
}, 60_000);

test("a setup that no initial state of the model matches is refused, because the chart would draw nothing and pass every rule", async () => {
  await expect(chartOf({ limit: 4, count: 0 })).rejects.toThrow(
    "formal/Counter.tla.ts: no initial state of Counter matches the chart's setup",
  );
});

test("a setup that pins no variable is refused, because the chart would draw every setup of the model", async () => {
  await expect(chartOf({})).rejects.toThrow(/Counter: the chart setup pins no variable/);
});

test("the view and the setup are named beside the model", () => {
  expect(besideModel(model, ".view.ts")).toBe("formal/Counter.view.ts");
  expect(besideModel("formal/tabs/RovingList.tla.ts", ".chart.ts")).toBe(
    "formal/tabs/RovingList.chart.ts",
  );
  expect(() => besideModel("formal/tabs/roving-list.ts", ".view.ts")).toThrow(
    /a model's name ends with \.tla\.ts\./,
  );
});

test.each(["check-model.ts", "chart-model.ts"])(
  "%s with no model prints its usage line and exits 2",
  (script) => {
    const printed = run(
      process.execPath,
      [join(repositoryRoot, "scripts", script)],
      repositoryRoot,
    );
    expect([printed.status, printed.stderr]).toEqual([2, `usage: ${script} <model>.tla.ts\n`]);
  },
);
