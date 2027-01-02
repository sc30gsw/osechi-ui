import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { modelSuffix, runTlc, treeWith } from "#/scripts/formal/tlc.ts";
import { type TlaValue } from "#/scripts/formal/tla-value.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export type ChartSetup = Readonly<Record<string, TlaValue>>;

export function besideModel(model: string, suffix: string): string {
  if (!model.endsWith(modelSuffix)) {
    throw new Error(`${model}: a model's name ends with ${modelSuffix}.`);
  }
  return `${model.slice(0, -modelSuffix.length)}${suffix}`;
}

export function modelOfChart(chart: string, root: string = repositoryRoot): string {
  const model = chart.replace(/\.(?:chart|view)\.ts$/, modelSuffix);
  if (!existsSync(join(root, model))) throw new Error(`${chart} has no model beside it.`);
  return model;
}

function pinnedBy(module: string, setup: ChartSetup): string[] {
  const names = Object.keys(setup);
  if (names.length === 0) {
    throw new Error(
      `${module}: the chart setup pins no variable, so the chart would draw every setup of the model. Name the variables of the setup the playground renders.`,
    );
  }
  return names;
}

function noStateMatches(model: string): Error {
  return new Error(
    `${model}: no initial state of ${basename(besideModel(model, ""))} matches the chart's setup, so the chart would draw nothing and pass every rule. Pin the variables of a setup the model starts in.`,
  );
}

function differsFrom(name: string, value: TlaValue): string[] {
  if (Array.isArray(value)) {
    return [
      `[...${name}].length !== ${value.length}`,
      ...value.flatMap((item, index) => differsFrom(`[...${name}][${index}]`, item)),
    ];
  }
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, held]) => differsFrom(`${name}.${key}`, held));
  }
  return [`${name} !== ${JSON.stringify(value)}`];
}

export async function checkedChart(
  model: string,
  setup: ChartSetup,
  root: string = repositoryRoot,
): Promise<string> {
  const names = pinnedBy(basename(besideModel(model, "")), setup);
  const pinned = names.flatMap((name) => differsFrom(name, setup[name])).join(" || ");
  const source = `${readFileSync(join(root, model), "utf8")}\nif (${pinned}) process.exit();\n`;
  const chart = basename(besideModel(model, `Chart${modelSuffix}`));
  const tree = treeWith(root, chart, source);
  try {
    if ((await runTlc(chart, { root: tree })).distinct === 0) throw noStateMatches(model);
  } finally {
    rmSync(tree, { recursive: true, force: true });
  }
  return source;
}

export async function checkAndWriteChart(model: string, setup: ChartSetup): Promise<string> {
  const source = await checkedChart(model, setup);
  const file = join(repositoryRoot, besideModel(model, `Chart${modelSuffix}`));
  writeFileSync(file, source);
  return file;
}
