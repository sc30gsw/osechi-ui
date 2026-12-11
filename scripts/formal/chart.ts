import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import { rulesOf, runTlc } from "#/scripts/formal/tlc.ts";
import { tlaText, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export type ChartSetup = Readonly<Record<string, TlaValue>>;
type ChartFiles = { folder: string; spec: string; config: string };

const specification = /^SPECIFICATION Spec$/m;
const setupPredicate = "PlaygroundSetup";
const setupSpecification = "PlaygroundSpec";

export const modelSuffix = ".tla";

export function besideModel(model: string, suffix: string): string {
  if (!model.endsWith(modelSuffix)) {
    throw new Error(`${model}: a model's name ends with ${modelSuffix}.`);
  }
  return `${model.slice(0, -modelSuffix.length)}${suffix}`;
}

function chartModuleOf(module: string): string {
  return `${module}Chart`;
}

function chartSpecOf(module: string, setup: ChartSetup): string {
  const names = Object.keys(setup);
  if (names.length === 0) {
    throw new Error(
      `${module}: the chart setup pins no variable, so the chart would draw every setup of the model. Name the variables of the setup the playground renders.`,
    );
  }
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
  const module = basename(model, modelSuffix);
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
      throw new Error(
        `${model}: no initial state of ${module} matches the chart's setup, so the chart would draw nothing and pass every rule. Pin the variables of a setup the model starts in.`,
      );
    }
  } catch (error) {
    rmSync(folder, { recursive: true, force: true });
    throw error;
  }
  return files;
}
