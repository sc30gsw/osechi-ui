import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import {
  besideModel,
  type ChartSetup,
  modelSuffix,
  checkAndWriteChartFiles,
} from "#/scripts/formal/chart.ts";
import { checkerCommand } from "#/scripts/formal/tlc.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const chartChecker = join(repositoryRoot, "scripts/formal/chart-checker.ts");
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

const files = await checkAndWriteChartFiles(model, await setupIn(besideModel(model, ".chart.ts")));

console.log(
  [
    `The chart of ${model} is ready to draw:`,
    `  spec       ${files.spec}`,
    `  config     ${files.config}`,
    `  view       ${join(repositoryRoot, besideModel(model, ".view.ts"))}`,
    `  JAVA       ${chartChecker}`,
    `  TLA2TOOLS  ${checkerCommand}`,
    "",
    "Read pstack's statechart skill and follow it with these: it checks every rule of the config and draws the chart in the view's words.",
  ].join("\n"),
);
