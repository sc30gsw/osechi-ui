import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import {
  type CheckOptions,
  type CheckResult,
  type CompiledSpec,
  check,
  compile,
  type ModelConfig,
  parseConfig,
} from "tla-ts";
import { bundledModel } from "#/scripts/formal/bundle.ts";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { openProgram, virtualFile } from "#/scripts/syntax.ts";
import { parseStateGraph, type StateGraph } from "#/scripts/formal/state-graph.ts";
import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export type ModelStart = Readonly<Record<string, TlaValue>>;

type CompiledModel = { model: string; module: string; source: string; spec: CompiledSpec };

type CompiledCheck = Pick<CheckOptions, "dump" | "writeFile"> & {
  overrides?: Partial<ModelConfig>;
};

export function moduleNameOf(model: string): string {
  return basename(model, ".ts")
    .split(/[^A-Za-z0-9]+/)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join("");
}

const modelGlobals = "declare const process: { exit(): never };\n";

function typeErrorsOf(bundled: string): string[] {
  const file = virtualFile(bundled, ".ts");
  const program = openProgram([file, virtualFile(modelGlobals, ".d.ts")], "formalModel");
  try {
    return program.errorsIn(file).map(({ text }) => text);
  } finally {
    program.dispose();
  }
}

export async function compileModel(model: string, source?: string): Promise<CompiledModel> {
  const bundled = bundledModel(model, source);
  const errors = typeErrorsOf(bundled);
  if (errors.length > 0) {
    throw new Error(
      `${model} does not type-check as tla-ts reads it, strictly and with no DOM: ${errors.join(" ")}`,
    );
  }
  return {
    model,
    module: moduleNameOf(model),
    source: bundled,
    spec: await compile({ source: bundled, fileName: join(repositoryRoot, model) }),
  };
}

export function checkCompiled(
  { spec }: CompiledModel,
  { overrides, ...options }: CompiledCheck = {},
): Promise<CheckResult> {
  return check({
    ...options,
    source: spec.source,
    config: { ...parseConfig(spec.config), checkDeadlock: true, ...overrides },
    loadModule: spec.loadModule,
    preparedModules: spec.preparedModules,
    learnEvalSource: spec.learnEvalSource,
  });
}

const graphFolder = join(formalScratchRoot, "graphs");
const tlaTsVersion: string = JSON.parse(
  readFileSync(join(repositoryRoot, "node_modules", "tla-ts", "package.json"), "utf8"),
).version;
const harness = readFileSync(import.meta.filename, "utf8");
const keptSince = Date.now() - 7 * 24 * 60 * 60 * 1_000;

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

async function keptOnce(file: string, make: () => Promise<string>): Promise<string> {
  const lock = `${file}.lock`;
  mkdirSync(dirname(file), { recursive: true });
  while (!existsSync(file)) {
    try {
      writeFileSync(lock, String(process.pid), { flag: "wx" });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const holder = Number(readFileSync(lock, "utf8"));
      if (holder > 0 && !isRunning(holder)) rmSync(lock, { force: true });
      else await delay(1_000);
      continue;
    }
    try {
      if (existsSync(file)) break;
      const text = await make();
      const written = `${file}.${process.pid}`;
      writeFileSync(written, text);
      renameSync(written, file);
    } finally {
      rmSync(lock, { force: true });
    }
  }
  return readFileSync(file, "utf8");
}

function startsWith(name: string, value: TlaValue): string {
  if (Array.isArray(value)) {
    const held = `(${name} as unknown as Set<unknown>)`;
    return [
      `${held}.size === ${value.length}`,
      ...value.map((member) => `${held}.has(${JSON.stringify(member)})`),
    ].join(" && ");
  }
  if (value !== null && typeof value === "object") {
    throw new Error(`a start pins ${name} to a record, which a start cannot pin yet.`);
  }
  return `(${name} as unknown) === ${value === undefined ? "undefined" : JSON.stringify(value)}`;
}

export function startGuardOf(starts: readonly ModelStart[]): string {
  const each = starts.map(
    (start) =>
      `(${Object.entries(start)
        .map(([name, value]) => startsWith(name, value))
        .join(" && ")})`,
  );
  return `if (!(${each.join(" || ")})) process.exit();\n`;
}

async function dumpedGraphOf(model: string, source: string | undefined): Promise<string> {
  const dumped: string[] = [];
  const result = await checkCompiled(await compileModel(model, source), {
    dump: { path: "graph.dot", dot: true, actionLabels: true },
    writeFile: (_path, content) => {
      dumped.push(typeof content === "string" ? content : new TextDecoder().decode(content));
    },
  });
  if (result.status !== "success") {
    throw new Error(
      `tla-ts did not pass ${model}, so it has no state graph to replay: ${result.status}${result.violation === undefined ? "" : `, ${result.violation.name}`}${result.failure === undefined ? "" : `, ${result.failure.message}`}.`,
    );
  }
  return dumped.join("");
}

export async function checkedGraph(
  model: string,
  starts?: readonly ModelStart[],
): Promise<StateGraph> {
  const source =
    starts === undefined
      ? undefined
      : `${readFileSync(join(repositoryRoot, model), "utf8")}\n${startGuardOf(starts)}`;
  const bundled = bundledModel(model, source);
  const key = createHash("sha256")
    .update(JSON.stringify([tlaTsVersion, harness, bundled]))
    .digest("hex")
    .slice(0, 32);
  const file = join(graphFolder, `${key}.dot`);
  const graph = parseStateGraph(
    await keptOnce(file, async () => {
      const dumped = await dumpedGraphOf(model, source);
      for (const older of readdirSync(graphFolder)) {
        if (older.endsWith(".dot") && statSync(join(graphFolder, older)).mtimeMs < keptSince) {
          rmSync(join(graphFolder, older), { force: true });
        }
      }
      return dumped;
    }),
  );
  if (graph.states.size === 0) {
    throw new Error(`tla-ts passed ${model} but dumped no state graph to replay.`);
  }
  return graph;
}
