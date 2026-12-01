import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { type CheckOptions, type CheckResult, check, type ModelConfig, parseConfig } from "tla-ts";
import { formalScratchRoot, tlaTsCli } from "#/scripts/formal/paths.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { parseStateGraph, type StateGraph } from "#/scripts/formal/state-graph.ts";

type CompiledModel = { model: string; module: string; spec: string; config: string };

type CompiledCheck = Pick<CheckOptions, "dump" | "writeFile"> & {
  root?: { source: string; config: string };
  overrides?: Partial<ModelConfig>;
};

type ModelRun = CompiledModel & { result: CheckResult; graph: StateGraph | undefined };

type RunOptions = { dump?: boolean; source?: string };

const moduleHeader = /^-{4,}\s*MODULE\s+(\w+)\s*-{4,}/m;

export function compileModel(model: string, source?: string): CompiledModel {
  mkdirSync(formalScratchRoot, { recursive: true });
  const scratch = mkdtempSync(join(formalScratchRoot, "compile-"));
  try {
    const copy = join(scratch, basename(model));
    const noCheck = join(scratch, "compile-only.cfg");
    writeFileSync(copy, source ?? readFileSync(join(repositoryRoot, model), "utf8"));
    writeFileSync(noCheck, "");
    const run = spawnSync(
      process.execPath,
      [tlaTsCli, "-noGenerateSpecTE", "-config", noCheck, copy],
      {
        cwd: scratch,
        encoding: "utf8",
      },
    );
    const output = `${run.stdout}${run.stderr}`.replaceAll(scratch, "<scratch>");
    const written = readdirSync(scratch).find((file) => file.endsWith(".tla"));
    const spec = written === undefined ? undefined : join(scratch, written);
    if (spec === undefined) throw new Error(`tla-ts could not compile ${model}:\n${output}`);
    const text = readFileSync(spec, "utf8");
    const module = moduleHeader.exec(text)?.[1];
    if (module === undefined)
      throw new Error(`${model}: tla-ts wrote a spec with no MODULE header.`);
    return {
      model,
      module,
      spec: text,
      config: readFileSync(spec.replace(/\.tla$/, ".cfg"), "utf8"),
    };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function checkCompiled(
  compiled: CompiledModel,
  { root, overrides, ...options }: CompiledCheck = {},
): Promise<CheckResult> {
  return check({
    ...options,
    source: root?.source ?? compiled.spec,
    config: { ...parseConfig(root?.config ?? compiled.config), ...overrides },
    loadModule: (name) => (name === compiled.module ? compiled.spec : undefined),
  });
}

export async function runModel(model: string, options: RunOptions = {}): Promise<ModelRun> {
  const compiled = compileModel(model, options.source);
  const dumped: string[] = [];
  const result = await checkCompiled(
    compiled,
    options.dump === true
      ? {
          dump: { path: "graph.dot", dot: true, actionLabels: true },
          writeFile: (_path, content) => {
            dumped.push(typeof content === "string" ? content : new TextDecoder().decode(content));
          },
        }
      : {},
  );
  return {
    ...compiled,
    result,
    graph:
      options.dump === true && result.status === "success"
        ? parseStateGraph(dumped.join(""))
        : undefined,
  };
}

export async function checkedGraph(model: string): Promise<StateGraph> {
  const run = await runModel(model, { dump: true });
  if (run.graph !== undefined && run.graph.states.size === 0) {
    throw new Error(`tla-ts passed ${model} but dumped no state graph to replay.`);
  }
  if (run.graph === undefined) {
    throw new Error(
      `tla-ts did not pass ${model}, so it has no state graph to replay: ${run.result.status}${run.result.violation === undefined ? "" : `, ${run.result.violation.name}`}${run.result.failure === undefined ? "" : `, ${run.result.failure.message}`}.`,
    );
  }
  return run.graph;
}
