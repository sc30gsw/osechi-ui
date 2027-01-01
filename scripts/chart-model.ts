import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { besideModel, type ChartSetup, checkAndWriteChart } from "#/scripts/formal/chart.ts";
import { modelSuffix } from "#/scripts/formal/tlc.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const usage = `usage: chart-model.ts <model>${modelSuffix}`;

async function setupIn(file: string): Promise<ChartSetup> {
  const loaded: { setup?: unknown } = await import(pathToFileURL(join(repositoryRoot, file)).href);
  if (typeof loaded.setup !== "object" || loaded.setup === null || Array.isArray(loaded.setup)) {
    throw new Error(
      `${file}: a chart's setup module exports setup, the variables that name the playground setup the chart draws.`,
    );
  }
  return loaded.setup as ChartSetup;
}

const { positionals } = parseArgs({ allowPositionals: true });
const [model] = positionals;
if (model === undefined || positionals.length > 1) {
  console.error(usage);
  process.exit(2);
}

const setup = await setupIn(besideModel(model, ".chart.ts"));
const view = join(repositoryRoot, besideModel(model, ".view.ts"));

console.log(
  [
    `The chart of ${model} is ready to draw:`,
    `  spec  ${await checkAndWriteChart(model, setup)}`,
    `  view  ${view}`,
    "",
    "Read the tla skill and draw its statechart of this spec with this view. It marks a broken invariant only, so read scripts/check-model.ts for the other rules. Delete the spec after.",
  ].join("\n"),
);
