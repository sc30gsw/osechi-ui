import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import {
  besideModel,
  type ChartSetup,
  checkAndWriteChartFiles,
  checkAndWriteTypeScriptChart,
  modelSuffixes,
} from "#/scripts/formal/chart.ts";
import { checkerCommand, typeScriptModelSuffix } from "#/scripts/formal/tlc.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const chartChecker = join(repositoryRoot, "scripts/formal/chart-checker.ts");
const usage = `usage: chart-model.ts <model>{${modelSuffixes.join(",")}}`;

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

async function typeScriptChart(model: string): Promise<string[]> {
  return [
    `The chart of ${model} is ready to draw:`,
    `  spec  ${await checkAndWriteTypeScriptChart(model, setup)}`,
    `  view  ${view}`,
    "",
    "Read the tla skill and draw its statechart of this spec with this view. It marks a broken invariant only, so read scripts/check-model.ts for the other rules. Delete the spec after.",
  ];
}

async function tlaChart(model: string): Promise<string[]> {
  const files = await checkAndWriteChartFiles(model, setup);
  return [
    `The chart of ${model} is ready to draw:`,
    `  spec       ${files.spec}`,
    `  config     ${files.config}`,
    `  view       ${view}`,
    `  JAVA       ${chartChecker}`,
    `  TLA2TOOLS  ${checkerCommand}`,
    "",
    "Read pstack's statechart skill and follow it with these: it checks every rule of the config and draws the chart in the view's words.",
  ];
}

const lines = model.endsWith(typeScriptModelSuffix)
  ? await typeScriptChart(model)
  : await tlaChart(model);
console.log(lines.join("\n"));
