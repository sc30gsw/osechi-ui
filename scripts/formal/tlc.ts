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
import { basename, dirname, join } from "node:path";
import { formalScratchRoot } from "#/scripts/formal/paths.ts";
import { parseStateGraph, type StateGraph } from "#/scripts/formal/state-graph.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const tlcRelease = {
  version: "1.7.4",
  sha256: "936a262061c914694dfd669a543be24573c45d5aa0ff20a8b96b23d01e050e88",
  url: "https://github.com/tlaplus/tlaplus/releases/download/v1.7.4/tla2tools.jar",
  minimumJava: 11,
} as const;

type TlcRun = {
  spec: string;
  rule: string | undefined;
  generated: number;
  distinct: number;
  output: string;
  graph: StateGraph | undefined;
};

type RunOptions = {
  keepDumpAs?: string | undefined;
  config?: string;
  source?: string;
  root?: string;
};

type Collected = { stdout: string; stderr: string; missing: boolean };

const javaOptions = ["-XX:+UseParallelGC"];
const checkOptions = ["-workers", "1"];
const dumpOptions = ["-dump", "dot,actionlabels"];
const configName = "check.cfg";
const stagedFile = /\.(?:tla|cfg)$/;
const passed = "Model checking completed. No error has been found.";
const counts = /([\d,]+) states generated, ([\d,]+) distinct states found/;
const brokenRule =
  /^Error: (?:Invariant|Action property) (\w+) is violated(?: by the initial state)?[.:]/m;
const temporalBroke = /^Error: Temporal properties were violated\./m;
const deadlocked = /^Error: Deadlock reached\./m;
const errorLine = /^Error: .*$/m;

export function javaBinary(): string {
  return process.env.JAVA ?? "java";
}

function sha256Of(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function verified(file: string): string {
  const found = sha256Of(file);
  if (found !== tlcRelease.sha256) {
    throw new Error(
      `${file} is not TLC ${tlcRelease.version}: its SHA-256 is ${found}, not ${tlcRelease.sha256}. Point TLA2TOOLS at the release's tla2tools.jar, or remove the file so it is fetched again.`,
    );
  }
  return file;
}

export async function tlcJar(): Promise<string> {
  const named = process.env.TLA2TOOLS;
  if (named !== undefined && named !== "") return verified(named);
  const cached = join(formalScratchRoot, `tla2tools-${tlcRelease.version}.jar`);
  if (existsSync(cached)) return verified(cached);
  mkdirSync(formalScratchRoot, { recursive: true });
  const response = await fetch(tlcRelease.url).catch((error: unknown) => {
    throw new Error(
      `could not fetch TLC ${tlcRelease.version} from ${tlcRelease.url}: ${String(error)}. Download it, or set TLA2TOOLS to a tla2tools.jar with SHA-256 ${tlcRelease.sha256}.`,
    );
  });
  if (!response.ok) {
    throw new Error(`fetching ${tlcRelease.url} answered ${response.status}.`);
  }
  const partial = join(formalScratchRoot, `tla2tools-${tlcRelease.version}.${process.pid}.part`);
  writeFileSync(partial, Buffer.from(await response.arrayBuffer()));
  try {
    verified(partial);
  } catch (error) {
    rmSync(partial, { force: true });
    throw error;
  }
  renameSync(partial, cached);
  return cached;
}

function collect(command: string, args: string[], cwd: string): Promise<Collected> {
  return new Promise((resolve, reject) => {
    execFile(
      command,
      args,
      { cwd, encoding: "utf8", maxBuffer: Number.POSITIVE_INFINITY },
      (error, stdout, stderr) => {
        if (error !== null && "code" in error && error.code === "ENOENT") {
          resolve({ stdout, stderr, missing: true });
        } else if (error !== null && !("code" in error && typeof error.code === "number")) {
          reject(error);
        } else {
          resolve({ stdout, stderr, missing: false });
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

function withProperty(config: string, property: string): string {
  const names = rulesOf(config, "PROPERTIES");
  return config
    .split("\n")
    .filter((line) => !names.includes(line.trim()))
    .join("\n")
    .replace("PROPERTIES", `PROPERTIES\n  ${property}`);
}

function stageIn(scratch: string, spec: string, options: RunOptions): void {
  const folder = dirname(join(options.root ?? repositoryRoot, spec));
  for (const file of readdirSync(folder)) {
    if (stagedFile.test(file)) copyFileSync(join(folder, file), join(scratch, file));
  }
  const module = basename(spec);
  if (options.source !== undefined) writeFileSync(join(scratch, module), options.source);
  writeFileSync(
    join(scratch, configName),
    options.config ?? readFileSync(join(folder, module.replace(/\.tla$/, ".cfg")), "utf8"),
  );
}

function brokenRuleIn(stdout: string): string | undefined {
  const name = brokenRule.exec(stdout)?.[1];
  if (name !== undefined) return name;
  if (temporalBroke.test(stdout)) return "temporal";
  return deadlocked.test(stdout) ? "deadlock" : undefined;
}

function countsIn(stdout: string): { generated: number; distinct: number } {
  const ranCounts = counts.exec(stdout);
  return { generated: numberOf(ranCounts?.[1] ?? "0"), distinct: numberOf(ranCounts?.[2] ?? "0") };
}

async function execute(spec: string, options: RunOptions): Promise<TlcRun> {
  const jar = await tlcJar();
  mkdirSync(formalScratchRoot, { recursive: true });
  const scratch = mkdtempSync(join(formalScratchRoot, "tlc-"));
  try {
    stageIn(scratch, spec, options);
    const graphFile = join(scratch, "graph.dot");
    const args = [
      ...javaOptions,
      `-Djava.io.tmpdir=${scratch}`,
      "-cp",
      jar,
      "tlc2.TLC",
      ...checkOptions,
      "-metadir",
      join(scratch, "states"),
      ...(options.keepDumpAs !== undefined ? [...dumpOptions, graphFile] : []),
      "-config",
      configName,
      basename(spec),
    ];
    const { stdout, stderr, missing } = await collect(javaBinary(), args, scratch);
    if (missing) {
      throw new Error(
        `TLC needs Java ${tlcRelease.minimumJava} or later, and ${javaBinary()} was not found. Install one, or set JAVA to its binary.`,
      );
    }
    const output = `${stdout}${stderr}`.replaceAll(scratch, "<scratch>");
    const rule = brokenRuleIn(stdout);
    if (rule === undefined && !stdout.includes(passed)) {
      const message = errorLine.exec(stdout)?.[0] ?? "TLC did not finish";
      throw new Error(`TLC could not check ${spec}: ${message}\n${output}`);
    }
    const graph =
      options.keepDumpAs !== undefined && rule === undefined && existsSync(graphFile)
        ? parseStateGraph(readFileSync(graphFile, "utf8"))
        : undefined;
    if (
      options.keepDumpAs !== undefined &&
      graph?.states.size === countsIn(stdout).distinct &&
      graph.states.size > 0
    ) {
      mkdirSync(dirname(options.keepDumpAs), { recursive: true });
      renameSync(graphFile, options.keepDumpAs);
    }
    return { spec, rule, ...countsIn(stdout), output, graph };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export async function runTlc(spec: string, options: RunOptions = {}): Promise<TlcRun> {
  const run = await execute(spec, options);
  if (run.rule !== "temporal") return run;
  const config =
    options.config ??
    readFileSync(
      join(
        dirname(join(options.root ?? repositoryRoot, spec)),
        basename(spec).replace(/\.tla$/, ".cfg"),
      ),
      "utf8",
    );
  for (const property of rulesOf(config, "PROPERTIES")) {
    const alone = await execute(spec, {
      ...options,
      keepDumpAs: undefined,
      config: withProperty(config, property),
    });
    if (alone.rule === "temporal") {
      return {
        ...run,
        rule: property,
        output: run.output.replace(
          "Error: Temporal properties were violated.",
          `Error: Temporal property ${property} was violated.`,
        ),
      };
    }
  }
  return run;
}

function dumpFileOf(spec: string, root: string): string {
  const folder = dirname(join(root, spec));
  const staged = readdirSync(folder)
    .filter((file) => stagedFile.test(file))
    .sort()
    .map((file) => [file, readFileSync(join(folder, file), "utf8")]);
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        tlcRelease.sha256,
        javaOptions,
        checkOptions,
        dumpOptions,
        basename(spec),
        staged,
      ]),
    )
    .digest("hex");
  return join(formalScratchRoot, "graphs", `${key}.dot`);
}

export async function checkedGraph(
  spec: string,
  { root = repositoryRoot }: { root?: string } = {},
): Promise<StateGraph> {
  const dumpFile = dumpFileOf(spec, root);
  if (existsSync(dumpFile)) return parseStateGraph(readFileSync(dumpFile, "utf8"));
  const run = await runTlc(spec, { keepDumpAs: dumpFile, root });
  if (run.rule !== undefined) {
    throw new Error(
      `TLC did not pass ${spec}, so it has no state graph to replay: ${run.rule} broke.`,
    );
  }
  if (run.graph === undefined || run.graph.states.size === 0) {
    throw new Error(`TLC passed ${spec} but dumped no state graph to replay.`);
  }
  return run.graph;
}
