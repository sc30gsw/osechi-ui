import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative } from "node:path";
import { createInterface } from "node:readline";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import { parseStateGraph, type StateGraph } from "#/scripts/formal/state-graph.ts";
import type { Vars } from "#/scripts/formal/tla-value.ts";
import { importClosure } from "#/scripts/import-closure.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const typeScriptModelSuffix = ".tla.ts";

const require = createRequire(import.meta.url);
const checkerPackage: { version: string; bin: { tla: string } } = require("tla/package.json");
export const checkerCommand = join(
  dirname(require.resolve("tla/package.json")),
  checkerPackage.bin.tla,
);

export type TlcRun = {
  spec: string;
  rule: string | undefined;
  generated: number;
  distinct: number;
  output: string;
  graph: StateGraph | undefined;
};

type RunOptions = {
  keepGraph?: boolean;
  mayIdle?: boolean;
  startsNarrowed?: boolean;
  config?: string;
  source?: string;
  root?: string;
  timeoutMs?: number;
};

type Collected = { stdout: string; stderr: string };

const checkOptions = ["-workers", "1", "-noTE"];
const dumpOptions = ["-dump", "dot,actionlabels"];
const throwsBreak = "-strictThrows";
const namesEachAction = ["-coverage", "1", "-simulate", "num=1", "-depth", "1"];
const givenConfigName = "check.cfg";
const stagedFile = /\.(?:tla|cfg)$/;
const passed = "Model checking completed. No error has been found.";
const counts = /([\d,]+) states generated, ([\d,]+) distinct states found/;
const brokenRule =
  /^Error: (?:Invariant|Action property) (\w+) is violated(?: by the initial state)?[.:]/m;
const brokenInAStep = /^"\w+ throws: (.+) \(arguments /m;
const engineThrows = /^"(tla-ts can't read the message that Node writes for an error it throws)"$/m;
const brokenTemporal = /^Error: Temporal propert(?:y|ies) (\w+)\b.* (?:was|were) violated\./m;
const leadsToRule = /^export (const \w+ = )TLA\.leadsTo\(/gm;
const leadsToAsUncalledFunction = "$1() => Array.of(";
const neverCalled = /^tla-ts calls no .+$/m;
const coveredAction = /^<(\w+) line [^>]+>: \d+:\d+$/gm;
const startOfTheStates = "Init";
const deadlocked = /^Error: Deadlock reached\./m;
const tooltip = ',tooltip="';
const errorLine = /^Error: .*$/m;

function collect(args: string[], cwd: string, timeout: number): Promise<Collected> {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [checkerCommand, ...args],
      { cwd, encoding: "utf8", maxBuffer: Number.POSITIVE_INFINITY, timeout },
      (error, stdout, stderr) => {
        if (error !== null && !("code" in error && typeof error.code === "number")) {
          reject(error);
        } else {
          resolve({ stdout, stderr });
        }
      },
    );
  });
}

function numberOf(text: string): number {
  return Number(text.replaceAll(",", ""));
}

export function rulesOf(config: string, section: "INVARIANTS" | "PROPERTIES"): string[] {
  const lines = config.split("\n");
  const start = lines.findIndex((line) => line.trim() === section);
  if (start === -1) return [];
  const end = lines.findIndex((line, index) => index > start && /^\S/.test(line));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

function configBeside(module: string): string {
  return module.replace(/\.tla$/, ".cfg");
}

function stageIn(scratch: string, spec: string, options: RunOptions): string {
  const folder = dirname(join(options.root ?? repositoryRoot, spec));
  for (const file of readdirSync(folder)) {
    if (stagedFile.test(file)) copyFileSync(join(folder, file), join(scratch, file));
  }
  const module = basename(spec);
  if (options.source !== undefined) writeFileSync(join(scratch, module), options.source);
  if (options.config === undefined) return configBeside(module);
  writeFileSync(join(scratch, givenConfigName), options.config);
  return givenConfigName;
}

function brokenRuleIn(stdout: string): string | undefined {
  const name = [brokenRule, brokenTemporal, brokenInAStep, engineThrows]
    .map((broken) => broken.exec(stdout)?.[1])
    .find((found) => found !== undefined);
  if (name !== undefined) return name;
  return deadlocked.test(stdout) ? "deadlock" : undefined;
}

function countsIn(stdout: string): { generated: number; distinct: number } {
  const ranCounts = counts.exec(stdout);
  return { generated: numberOf(ranCounts?.[1] ?? "0"), distinct: numberOf(ranCounts?.[2] ?? "0") };
}

type CheckerRun = { input: readonly string[]; dumpFile: string; cwd: string };

function isTypeScriptModel(spec: string): boolean {
  return spec.endsWith(typeScriptModelSuffix);
}

function tlaRunOf(scratch: string, spec: string, options: RunOptions): CheckerRun {
  const config = stageIn(scratch, spec, options);
  const module = basename(spec);
  return {
    input: ["-config", config, module],
    dumpFile: tlaDumpFileOf(scratch, module),
    cwd: scratch,
  };
}

function typeScriptRunOf(spec: string, options: RunOptions): CheckerRun {
  if (options.source !== undefined || options.config !== undefined) {
    throw new Error(
      `${spec} is checked where it is, because it imports the code it checks. Edit the file instead of giving a source or a config.`,
    );
  }
  const cwd = options.root ?? repositoryRoot;
  return { input: [throwsBreak, spec], dumpFile: typeScriptDumpFileOf(cwd, spec), cwd };
}

export function treeWith(root: string, file: string, source: string): string {
  const tree = mkdtempSync(join(tmpdir(), "tla-tree-"));
  for (const entry of readdirSync(root)) {
    if (entry !== file) symlinkSync(join(root, entry), join(tree, entry));
  }
  writeFileSync(join(tree, file), source);
  return tree;
}

function treeWithoutLeadsToRules(root: string, spec: string): string | undefined {
  const source = readFileSync(join(root, spec), "utf8");
  const steps = source.replaceAll(leadsToRule, leadsToAsUncalledFunction);
  if (/\bleadsTo\b/.test(steps)) {
    throw new Error(
      `${spec} states a rule in a way that its graph can't leave out. Write \`export const name = TLA.leadsTo(from, to);\`.`,
    );
  }
  return steps === source ? undefined : treeWith(root, basename(spec), steps);
}

async function collectedRun(
  spec: string,
  { input, cwd }: CheckerRun,
  scratch: string,
  graphFile: string,
  { keepGraph = false, timeoutMs = 0 }: RunOptions,
): Promise<Collected> {
  const check = (folder: string, args: readonly string[]) =>
    collect([...checkOptions, "-metadir", join(scratch, folder), ...args], cwd, timeoutMs);
  const dump = keepGraph ? [...dumpOptions, graphFile] : [];
  const tree =
    keepGraph && isTypeScriptModel(spec) ? treeWithoutLeadsToRules(cwd, spec) : undefined;
  if (tree === undefined) return check("states", [...dump, ...input]);
  try {
    const runs = await Promise.allSettled([
      check("states", input),
      check("steps-only", [...dump, throwsBreak, join(tree, basename(spec))]),
    ]);
    const [rules, steps] = runs.map((run) => {
      if (run.status === "rejected") throw run.reason;
      return run.value;
    });
    const isWhole = countsIn(steps.stdout).distinct === countsIn(rules.stdout).distinct;
    if (rules.stdout.includes(passed) && !isWhole) {
      throw new Error(
        `tla-ts reached other states of ${spec} without its TLA.leadsTo rules:\n${steps.stdout}${steps.stderr}`,
      );
    }
    return rules;
  } finally {
    rmSync(tree, { recursive: true, force: true });
  }
}

async function dropTooltips(graphFile: string): Promise<string> {
  const lines: string[] = [];
  for await (const line of createInterface({ input: createReadStream(graphFile) })) {
    lines.push(line.split(tooltip, 1)[0]);
  }
  const dot = lines.join("\n");
  writeFileSync(graphFile, dot);
  return dot;
}

async function idleActionsOf(
  spec: string,
  { edges }: StateGraph,
  { input, cwd }: CheckerRun,
  scratch: string,
): Promise<string[]> {
  const metadata = ["-metadir", join(scratch, "names")];
  const { stdout } = await collect(
    [...checkOptions, ...metadata, ...namesEachAction, ...input],
    cwd,
    0,
  );
  const names = new Set([...stdout.matchAll(coveredAction)].map(([, name = ""]) => name));
  if (names.size === 0) throw new Error(`tla-ts named no action of ${spec}:\n${stdout}`);
  const taken = new Set(edges.map(({ label }) => label.split("(", 1)[0]));
  return [...names].filter((name) => name !== startOfTheStates && !taken.has(name));
}

export async function runTlc(spec: string, options: RunOptions = {}): Promise<TlcRun> {
  mkdirSync(formalScratchRoot, { recursive: true });
  const scratch = mkdtempSync(join(formalScratchRoot, "tlc-"));
  try {
    const run = isTypeScriptModel(spec)
      ? typeScriptRunOf(spec, options)
      : tlaRunOf(scratch, spec, options);
    const graphFile = join(scratch, "graph.dot");
    const { stdout, stderr } = await collectedRun(spec, run, scratch, graphFile, options);
    const output = `${stdout}${stderr}`.replaceAll(scratch, "<scratch>");
    const rule = brokenRuleIn(stdout);
    const uncalled = neverCalled.exec(output)?.[0];
    if (rule === undefined && (uncalled !== undefined || !stdout.includes(passed))) {
      const message = uncalled ?? errorLine.exec(stdout)?.[0] ?? "tla-ts did not finish";
      throw new Error(`tla-ts could not check ${spec}: ${message}\n${output}`);
    }
    const graph =
      options.keepGraph && rule === undefined && existsSync(graphFile)
        ? parseStateGraph(await dropTooltips(graphFile))
        : undefined;
    const idle =
      graph === undefined || options.mayIdle || options.startsNarrowed || !isTypeScriptModel(spec)
        ? []
        : await idleActionsOf(spec, graph, run, scratch);
    if (idle.length > 0) {
      throw new Error(
        `${spec} never takes ${idle.join(" or ")}, so no rule checks it. Give it a state in which it takes a step, or delete it.`,
      );
    }
    if (
      graph?.states.size === countsIn(stdout).distinct &&
      graph.states.size > 0 &&
      !options.mayIdle
    ) {
      mkdirSync(dirname(run.dumpFile), { recursive: true });
      renameSync(graphFile, run.dumpFile);
    }
    return { spec, rule, ...countsIn(stdout), output, graph };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function dumpFileFor(module: string, files: readonly (readonly [string, string])[]): string {
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        checkerPackage.version,
        checkOptions,
        namesEachAction,
        throwsBreak,
        dumpOptions,
        leadsToRule.source,
        leadsToAsUncalledFunction,
        module,
        files,
      ]),
    )
    .digest("hex");
  return join(formalScratchRoot, "graphs", `${key}.dot`);
}

function typeScriptDumpFileOf(root: string, spec: string): string {
  const files = importClosure([join(root, spec)]).map(
    (file) => [relative(root, file), readFileSync(file, "utf8")] as const,
  );
  return dumpFileFor(spec, files);
}

function tlaDumpFileOf(folder: string, module: string): string {
  const staged = readdirSync(folder)
    .filter((file) => stagedFile.test(file))
    .sort()
    .map((file) => [file, readFileSync(join(folder, file), "utf8")] as const);
  return dumpFileFor(module, staged);
}

function onlyFrom(starts: readonly Vars[]): string {
  const isAt = (start: Vars) =>
    Object.entries(start)
      .map(
        ([name, value]) => `JSON.stringify(${name}) === ${JSON.stringify(JSON.stringify(value))}`,
      )
      .join(" && ");
  return `if (!(${starts.map(isAt).join(" || ")})) process.exit();\n`;
}

async function graphFrom(spec: string, root: string, starts: readonly Vars[]): Promise<StateGraph> {
  if (!isTypeScriptModel(spec)) {
    throw new Error(`${spec} takes its starts from its config, so give it a config of its own.`);
  }
  const file = basename(spec);
  const tree = treeWith(
    root,
    file,
    `${readFileSync(join(root, spec), "utf8")}\n${onlyFrom(starts)}`,
  );
  try {
    return await keptGraph(file, { root: tree, startsNarrowed: true });
  } finally {
    rmSync(tree, { recursive: true, force: true });
  }
}

export function checkedGraph(
  spec: string,
  { root = repositoryRoot, from }: { root?: string; from?: readonly Vars[] } = {},
): Promise<StateGraph> {
  return from === undefined ? keptGraph(spec, { root }) : graphFrom(spec, root, from);
}

async function keptGraph(
  spec: string,
  options: { root: string; startsNarrowed?: boolean },
): Promise<StateGraph> {
  const { root } = options;
  const dumpFile = isTypeScriptModel(spec)
    ? typeScriptDumpFileOf(root, spec)
    : tlaDumpFileOf(dirname(join(root, spec)), basename(spec));
  if (existsSync(dumpFile)) return parseStateGraph(readFileSync(dumpFile, "utf8"));
  const run = await runTlc(spec, { ...options, keepGraph: true });
  if (run.rule !== undefined) {
    throw new Error(
      `tla-ts did not pass ${spec}, so it has no state graph to replay: ${run.rule} broke.`,
    );
  }
  if (run.graph === undefined || run.graph.states.size === 0) {
    throw new Error(
      options.startsNarrowed
        ? `${spec} has no start that matches one of the starts asked for.`
        : `tla-ts passed ${spec} but dumped no state graph to replay.`,
    );
  }
  return run.graph;
}
