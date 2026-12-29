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
  { longestCheckMs = 300_000 }: { longestCheckMs?: number } = {},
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

  const verdictOn = async (
    kernel: string,
    broken: KernelBreak,
  ): Promise<{ verdict: Verdict; why?: string }> => {
    const copy = copyOf(root, files);
    try {
      writeFileSync(join(copy, kernel), broken.source);
      const { rule, graph } = await runTlc(model, {
        root: copy,
        keepGraph: true,
        mayIdle: true,
        timeoutMs: longestCheckMs,
      });
      if (rule !== undefined) return { verdict: "refused" };
      if (graph === undefined) return { verdict: "unfinished", why: "it gave no graph" };
      return { verdict: stepsIn(graph) === steps ? "unchanged" : "missed" };
    } catch (error) {
      return { verdict: "unfinished", why: String(error).split("\n", 1)[0] };
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  };

  const verdicts: { name: string; verdict: Verdict }[] = [];
  const left = pending.values();
  const work = async () => {
    for (const { kernel, ...broken } of left) {
      const { verdict, why } = await verdictOn(kernel, broken);
      verdicts.push({
        name: [`${kernel}, ${broken.name}`, ...(why === undefined ? [] : [why])].join(": "),
        verdict,
      });
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, work));

  const named = (wanted: Verdict) =>
    verdicts.filter(({ verdict }) => verdict === wanted).map(({ name }) => name);
  return {
    breaks: pending.length,
    unchanged: named("unchanged").length,
    missed: named("missed").sort(),
    unfinished: named("unfinished").sort(),
  };
}
