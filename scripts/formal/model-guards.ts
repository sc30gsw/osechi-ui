import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { breaksOf, type KernelBreak } from "#/scripts/formal/kernel-breaks.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { keyOf } from "#/scripts/formal/tla-value.ts";
import { runTlc } from "#/scripts/formal/tlc.ts";
import { importClosure } from "#/scripts/import-closure.ts";

type Verdict = "refused" | "unchanged" | "missed" | "unfinished";
type Guarded = {
  readonly breaks: number;
  readonly unchanged: number;
  readonly missed: string[];
  readonly unfinished: string[];
};

const longestCheckMs = 300_000;

function ranOutOfTime(error: unknown): boolean {
  return error instanceof Error && "killed" in error && error.killed === true;
}

function stepsIn(graph: StateGraph): string {
  const stateOf = (id: string) => keyOf(graph.states.get(id)?.vars);
  return keyOf(
    graph.edges.map(({ from, label, to }) => [stateOf(from), label, stateOf(to)].join(" ")).sort(),
  );
}

function manifestsAbove(root: string, file: string): string[] {
  const folder = dirname(file);
  const above = folder === "." ? [] : manifestsAbove(root, folder);
  const manifest = join(folder, "package.json");
  return existsSync(join(root, manifest)) ? [...above, manifest] : above;
}

function copyOf(root: string, files: readonly string[]): string {
  const copy = mkdtempSync(join(tmpdir(), "model-guards-"));
  for (const file of new Set(files.flatMap((each) => [each, ...manifestsAbove(root, each)]))) {
    mkdirSync(dirname(join(copy, file)), { recursive: true });
    copyFileSync(join(root, file), join(copy, file));
  }
  return copy;
}

export async function guardedBy(
  model: string,
  kernels: readonly string[],
  root: string,
): Promise<Guarded> {
  const filesOf = (options: { atRunTime: boolean }) =>
    importClosure([join(root, model)], options).map((file) => relative(root, file));
  const files = filesOf({ atRunTime: false });
  const run = filesOf({ atRunTime: true });
  const intact = await runTlc(model, { root, keepGraph: true });
  if (intact.graph === undefined) throw new Error(`${model} breaks ${intact.rule} as it is.`);
  const steps = stepsIn(intact.graph);
  const pending = kernels
    .filter((kernel) => run.includes(kernel))
    .flatMap((kernel) =>
      breaksOf(readFileSync(join(root, kernel), "utf8")).map((each) => ({ kernel, ...each })),
    );
  if (pending.length === 0) throw new Error(`${model} calls none of kernelModules.`);

  const verdictOn = async (kernel: string, broken: KernelBreak): Promise<Verdict> => {
    const copy = copyOf(root, files);
    try {
      writeFileSync(join(copy, kernel), broken.source);
      const { graph } = await runTlc(model, {
        root: copy,
        keepGraph: true,
        timeoutMs: longestCheckMs,
      });
      if (graph === undefined) return "refused";
      return stepsIn(graph) === steps ? "unchanged" : "missed";
    } catch (error) {
      return ranOutOfTime(error) ? "unfinished" : "refused";
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  };

  const verdicts = new Map<string, Verdict>();
  const left = pending.values();
  const work = async () => {
    for (const { kernel, ...broken } of left) {
      verdicts.set(`${kernel}, ${broken.name}`, await verdictOn(kernel, broken));
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, work));

  const named = (wanted: Verdict) =>
    [...verdicts].filter(([, verdict]) => verdict === wanted).map(([name]) => name);
  return {
    breaks: pending.length,
    unchanged: named("unchanged").length,
    missed: named("missed").sort(),
    unfinished: named("unfinished").sort(),
  };
}
