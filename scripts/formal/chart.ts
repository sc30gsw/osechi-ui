import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check, parseConfig } from "tla-ts";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import { compileModel } from "#/scripts/formal/run.ts";
import { tlaText, type TlaValue } from "#/scripts/formal/tla-value.ts";

export type ChartSetup = Readonly<Record<string, TlaValue>>;
type ChartFiles = { folder: string; spec: string; config: string; shim: string };

const shimScript = join(import.meta.dirname, "tla-ts-java.ts");
const specification = /^SPECIFICATION Spec$/m;
const setupPredicate = "PlaygroundSetup";
const setupSpecification = "PlaygroundSpec";

export const modelSuffix = ".model.ts";

export function besideModel(model: string, suffix: string): string {
  if (!model.endsWith(modelSuffix)) {
    throw new Error(`${model}: a model's name ends with ${modelSuffix}.`);
  }
  return `${model.slice(0, -modelSuffix.length)}${suffix}`;
}

function chartModuleOf(module: string): string {
  return `${module.replace(/Model$/, "")}Chart`;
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
      `${model}: tla-ts wrote no "SPECIFICATION Spec" line, so the chart cannot point its config at the setup.`,
    );
  }
  return config.replace(specification, `SPECIFICATION ${setupSpecification}`);
}

function shellWord(text: string): string {
  return `'${text.replaceAll("'", "'\\''")}'`;
}

async function initialStatesOf(
  model: string,
  module: string,
  spec: string,
  chart: string,
  config: string,
) {
  const result = await check({
    source: chart,
    config: { ...parseConfig(config), invariants: [], properties: [], checkDeadlock: false },
    loadModule: (name) => (name === module ? spec : undefined),
  });
  if (result.status !== "success") {
    throw new Error(
      `${model}: tla-ts could not check the chart's setup: ${result.status}${result.failure === undefined ? "" : `, ${result.failure.message}`}.`,
    );
  }
  return result.initialStates?.distinct ?? 0;
}

export async function writeChartFiles(
  model: string,
  setup: ChartSetup,
  source?: string,
): Promise<ChartFiles> {
  const { module, spec, config } = compileModel(model, source);
  const chart = chartModuleOf(module);
  const chartSpec = chartSpecOf(module, setup);
  const chartConfig = chartConfigOf(model, config);
  if ((await initialStatesOf(model, module, spec, chartSpec, chartConfig)) === 0) {
    throw new Error(
      `${model}: no initial state of ${module} matches the chart's setup, so the chart would draw nothing and pass every rule. Pin the variables of a setup the model starts in.`,
    );
  }
  mkdirSync(formalScratchRoot, { recursive: true });
  const folder = mkdtempSync(join(formalScratchRoot, `${chart}-`));
  const files = {
    folder,
    spec: join(folder, `${chart}.tla`),
    config: join(folder, `${chart}.cfg`),
    shim: join(folder, "java"),
  };
  writeFileSync(join(folder, `${module}.tla`), spec);
  writeFileSync(files.spec, chartSpec);
  writeFileSync(files.config, chartConfig);
  writeFileSync(
    files.shim,
    `#!/bin/sh\nexec ${shellWord(process.execPath)} ${shellWord(shimScript)} "$@"\n`,
  );
  chmodSync(files.shim, 0o755);
  return files;
}
