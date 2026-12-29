import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import { rulesOf, runTlc, treeWith, typeScriptModelSuffix } from "#/scripts/formal/tlc.ts";
import { tlaText, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export type ChartSetup = Readonly<Record<string, TlaValue>>;
type ChartFiles = { folder: string; spec: string; config: string };

const specification = /^SPECIFICATION Spec$/m;
const setupPredicate = "PlaygroundSetup";
const setupSpecification = "PlaygroundSpec";

const tlaSuffix = ".tla";
export const modelSuffixes = [typeScriptModelSuffix, tlaSuffix] as const;

export function besideModel(model: string, suffix: string): string {
  const own = modelSuffixes.find((each) => model.endsWith(each));
  if (own === undefined) {
    throw new Error(`${model}: a model's name ends with ${modelSuffixes.join(" or ")}.`);
  }
  return `${model.slice(0, -own.length)}${suffix}`;
}

export function modelOfChart(chart: string, root: string = repositoryRoot): string {
  const models = modelSuffixes.map((suffix) => chart.replace(/\.(?:chart|view)\.ts$/, suffix));
  const model = models.find((each) => existsSync(join(root, each)));
  if (model === undefined) throw new Error(`${chart} has no model beside it.`);
  return model;
}

function chartModuleOf(module: string): string {
  return `${module}Chart`;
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

export async function checkedTypeScriptChart(
  model: string,
  setup: ChartSetup,
  root: string = repositoryRoot,
): Promise<string> {
  const names = pinnedBy(basename(besideModel(model, "")), setup);
  const pinned = names.flatMap((name) => differsFrom(name, setup[name])).join(" || ");
  const source = `${readFileSync(join(root, model), "utf8")}\nif (${pinned}) process.exit();\n`;
  const chart = basename(besideModel(model, `Chart${typeScriptModelSuffix}`));
  const tree = treeWith(root, chart, source);
  try {
    if ((await runTlc(chart, { root: tree })).distinct === 0) throw noStateMatches(model);
  } finally {
    rmSync(tree, { recursive: true, force: true });
  }
  return source;
}

export async function checkAndWriteTypeScriptChart(
  model: string,
  setup: ChartSetup,
): Promise<string> {
  const source = await checkedTypeScriptChart(model, setup);
  const file = join(repositoryRoot, besideModel(model, `Chart${typeScriptModelSuffix}`));
  writeFileSync(file, source);
  return file;
}

function chartSpecOf(module: string, setup: ChartSetup): string {
  const names = pinnedBy(module, setup);
  return `${[
    `---- MODULE ${chartModuleOf(module)} ----`,
    `EXTENDS ${module}`,
    `${setupPredicate} ==`,
    ...names.map((name) => `  /\\ ${name} = ${tlaText(setup[name])}`),
    `${setupSpecification} == ${setupPredicate} /\\ Spec`,
    "====",
  ].join("\n")}\n`;
}

function chartConfigOf(model: string, config: string): string {
  if (!specification.test(config)) {
    throw new Error(
      `${model}: its config has no "SPECIFICATION Spec" line, so the chart cannot point its config at the setup.`,
    );
  }
  return config.replace(specification, `SPECIFICATION ${setupSpecification}`);
}

function withoutRules(config: string): string {
  const rules = new Set([...rulesOf(config, "PROPERTIES"), ...rulesOf(config, "INVARIANTS")]);
  return config
    .split("\n")
    .filter((line) => !rules.has(line.trim()) && !/^(?:INVARIANTS|PROPERTIES)$/.test(line.trim()))
    .join("\n");
}

export async function checkAndWriteChartFiles(
  model: string,
  setup: ChartSetup,
  root: string = repositoryRoot,
): Promise<ChartFiles> {
  const module = basename(model, tlaSuffix);
  const chart = chartModuleOf(module);
  const modelFolder = dirname(join(root, model));
  const chartSpec = chartSpecOf(module, setup);
  const chartConfig = chartConfigOf(
    model,
    readFileSync(join(modelFolder, `${module}.cfg`), "utf8"),
  );
  mkdirSync(formalScratchRoot, { recursive: true });
  const folder = mkdtempSync(join(formalScratchRoot, `${chart}-`));
  for (const file of readdirSync(modelFolder)) {
    if (file.endsWith(".tla")) copyFileSync(join(modelFolder, file), join(folder, file));
  }
  const files = {
    folder,
    spec: join(folder, `${chart}.tla`),
    config: join(folder, `${chart}.cfg`),
  };
  writeFileSync(files.spec, chartSpec);
  writeFileSync(files.config, chartConfig);
  try {
    const checked = await runTlc(join(dirname(model), `${chart}.tla`), {
      root,
      source: chartSpec,
      config: withoutRules(chartConfig),
    });
    if (checked.distinct === 0) {
      throw noStateMatches(model);
    }
  } catch (error) {
    rmSync(folder, { recursive: true, force: true });
    throw error;
  }
  return files;
}
