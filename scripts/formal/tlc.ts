import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import { parseStateGraph, type StateGraph } from "#/scripts/formal/state-graph.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const require = createRequire(import.meta.url);
const checkerPackage: { version: string; bin: { tla: string } } = require("tla/package.json");
export const checkerCommand = join(
  dirname(require.resolve("tla/package.json")),
  checkerPackage.bin.tla,
);

type TlcRun = {
  spec: string;
  rule: string | undefined;
  generated: number;
  distinct: number;
  output: string;
  graph: StateGraph | undefined;
};

type RunOptions = {
  keepGraph?: boolean;
  config?: string;
  source?: string;
  root?: string;
};

type Collected = { stdout: string; stderr: string };

const checkOptions = ["-workers", "1", "-noTE"];
const dumpOptions = ["-dump", "dot,actionlabels"];
const givenConfigName = "check.cfg";
const stagedFile = /\.(?:tla|cfg)$/;
const passed = "Model checking completed. No error has been found.";
const counts = /([\d,]+) states generated, ([\d,]+) distinct states found/;
const brokenRule =
  /^Error: (?:Invariant|Action property) (\w+) is violated(?: by the initial state)?[.:]/m;
const brokenTemporal = /^Error: Temporal propert(?:y|ies) (\w+)\b.* (?:was|were) violated\./m;
const deadlocked = /^Error: Deadlock reached\./m;
const errorLine = /^Error: .*$/m;

function collect(args: string[], cwd: string): Promise<Collected> {
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      [checkerCommand, ...args],
      { cwd, encoding: "utf8", maxBuffer: Number.POSITIVE_INFINITY },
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
  const name = (brokenRule.exec(stdout) ?? brokenTemporal.exec(stdout))?.[1];
  if (name !== undefined) return name;
  return deadlocked.test(stdout) ? "deadlock" : undefined;
}

function countsIn(stdout: string): { generated: number; distinct: number } {
  const ranCounts = counts.exec(stdout);
  return { generated: numberOf(ranCounts?.[1] ?? "0"), distinct: numberOf(ranCounts?.[2] ?? "0") };
}

export async function runTlc(spec: string, options: RunOptions = {}): Promise<TlcRun> {
  mkdirSync(formalScratchRoot, { recursive: true });
  const scratch = mkdtempSync(join(formalScratchRoot, "tlc-"));
  try {
    const config = stageIn(scratch, spec, options);
    const dumpFile = dumpFileOf(scratch, basename(spec));
    const graphFile = join(scratch, "graph.dot");
    const args = [
      ...checkOptions,
      "-metadir",
      join(scratch, "states"),
      ...(options.keepGraph ? [...dumpOptions, graphFile] : []),
      "-config",
      config,
      basename(spec),
    ];
    const { stdout, stderr } = await collect(args, scratch);
    const output = `${stdout}${stderr}`.replaceAll(scratch, "<scratch>");
    const rule = brokenRuleIn(stdout);
    if (rule === undefined && !stdout.includes(passed)) {
      const message = errorLine.exec(stdout)?.[0] ?? "tla-ts did not finish";
      throw new Error(`tla-ts could not check ${spec}: ${message}\n${output}`);
    }
    const graph =
      options.keepGraph && rule === undefined && existsSync(graphFile)
        ? parseStateGraph(readFileSync(graphFile, "utf8"))
        : undefined;
    if (graph?.states.size === countsIn(stdout).distinct && graph.states.size > 0) {
      mkdirSync(dirname(dumpFile), { recursive: true });
      renameSync(graphFile, dumpFile);
    }
    return { spec, rule, ...countsIn(stdout), output, graph };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function dumpFileOf(folder: string, module: string): string {
  const staged = readdirSync(folder)
    .filter((file) => stagedFile.test(file))
    .sort()
    .map((file) => [file, readFileSync(join(folder, file), "utf8")]);
  const key = createHash("sha256")
    .update(JSON.stringify([checkerPackage.version, checkOptions, dumpOptions, module, staged]))
    .digest("hex");
  return join(formalScratchRoot, "graphs", `${key}.dot`);
}

export async function checkedGraph(
  spec: string,
  { root = repositoryRoot }: { root?: string } = {},
): Promise<StateGraph> {
  const dumpFile = dumpFileOf(dirname(join(root, spec)), basename(spec));
  if (existsSync(dumpFile)) return parseStateGraph(readFileSync(dumpFile, "utf8"));
  const run = await runTlc(spec, { keepGraph: true, root });
  if (run.rule !== undefined) {
    throw new Error(
      `tla-ts did not pass ${spec}, so it has no state graph to replay: ${run.rule} broke.`,
    );
  }
  if (run.graph === undefined || run.graph.states.size === 0) {
    throw new Error(`tla-ts passed ${spec} but dumped no state graph to replay.`);
  }
  return run.graph;
}
