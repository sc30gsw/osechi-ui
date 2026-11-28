import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compileModel, formalScratchRoot } from "#/scripts/formal/run.ts";
import { tlaText, type TlaValue } from "#/scripts/formal/tla-value.ts";

export type ChartSetup = Readonly<Record<string, TlaValue>>;
export type ChartFiles = { folder: string; spec: string; config: string; shim: string };

const shimScript = join(import.meta.dirname, "tla-ts-java.ts");
const specification = /^SPECIFICATION Spec$/m;
const cdata = /<!\[CDATA\[([\s\S]*?)]]>/g;
const setupPredicate = "PlaygroundSetup";
const setupSpecification = "PlaygroundSpec";

export function withoutCdata(xml: string): string {
  return xml.replaceAll(cdata, (_, text: string) =>
    text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;"),
  );
}

export const modelSuffix = ".model.ts";

export function besideModel(model: string, suffix: string): string {
  if (!model.endsWith(modelSuffix)) {
    throw new Error(`${model}: a model's name ends with ${modelSuffix}.`);
  }
  return `${model.slice(0, -modelSuffix.length)}${suffix}`;
}

export function chartModuleOf(module: string): string {
  return `${module.replace(/Model$/, "")}Chart`;
}

export function chartSpecOf(module: string, setup: ChartSetup): string {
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

export function chartConfigOf(model: string, config: string): string {
  if (!specification.test(config)) {
    throw new Error(
      `${model}: tla-ts wrote no "SPECIFICATION Spec" line, so the chart cannot point its config at the setup.`,
    );
  }
  return config.replace(specification, `SPECIFICATION ${setupSpecification}`);
}

export function writeChartFiles(model: string, setup: ChartSetup, source?: string): ChartFiles {
  const { module, spec, config } = compileModel(model, source);
  const chart = chartModuleOf(module);
  mkdirSync(formalScratchRoot, { recursive: true });
  const folder = mkdtempSync(join(formalScratchRoot, `${chart}-`));
  const files = {
    folder,
    spec: join(folder, `${chart}.tla`),
    config: join(folder, `${chart}.cfg`),
    shim: join(folder, "java"),
  };
  writeFileSync(join(folder, `${module}.tla`), spec);
  writeFileSync(join(folder, `${module}.cfg`), config);
  writeFileSync(files.spec, chartSpecOf(module, setup));
  writeFileSync(files.config, chartConfigOf(model, config));
  writeFileSync(files.shim, `#!/bin/sh\nexec ${process.execPath} ${shimScript} "$@"\n`);
  chmodSync(files.shim, 0o755);
  return files;
}
