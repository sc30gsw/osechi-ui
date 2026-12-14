import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  describeEnd,
  testNameOf,
  validateChecks,
  verdictOf,
  withOutputTail,
  withSection,
  type Break,
  type CheckTree,
  type Edit,
  type ObservedTest,
  type Run,
  type SkillChecks,
} from "#/scripts/skill-checks.ts";
import { receiptLine } from "#/scripts/pull-request-text.ts";
import {
  coveredDigest,
  coveredEntriesOf,
  coveredPathsForDigest,
  coversPath,
  verificationSkillKind,
} from "#/scripts/verification-skills.ts";
import {
  cleanEnvironment,
  defaultExecute,
  gitIn,
  installIfNeeded,
  removeWorktree,
  resetWorktree,
  shareTaskCache,
  type ExecuteCommand,
} from "#/scripts/worktree-run.ts";

const executeNarrowed: ExecuteCommand = (run, worktreeDirectory, environment) =>
  defaultExecute(run, worktreeDirectory, environment, { narrowProjects: true });

export type RunMode = "all" | "run" | "breaks";

export type SkillRunResult = {
  readonly skill: string;
  readonly ok: boolean;
  readonly problems: readonly string[];
  readonly installMs: number;
};

export type RunSkillOptions = {
  readonly repoRoot: string;
  readonly skill: string;
  readonly checks: SkillChecks;
  readonly mode: RunMode;
  readonly execute?: ExecuteCommand;
  readonly jobs?: number;
};

export function replaceFileAtomically(target: string, write: (temporary: string) => void): void {
  mkdirSync(dirname(target), { recursive: true });
  const temporary = join(dirname(target), `.${basename(target)}.${process.pid}.tmp`);
  write(temporary);
  renameSync(temporary, target);
}

function mutationTarget(worktreeDirectory: string, file: string): string {
  const target = join(worktreeDirectory, file);
  return existsSync(target) ? realpathSync(target) : target;
}

function applyEdit(worktreeDirectory: string, edit: Edit): void {
  const target = mutationTarget(worktreeDirectory, edit.file);
  if ("copy" in edit) {
    const source = join(worktreeDirectory, edit.copy);
    replaceFileAtomically(target, (temporary) => copyFileSync(source, temporary));
    return;
  }
  const current = readFileSync(target, "utf8");
  const index = current.indexOf(edit.replace);
  if (index === -1 || current.indexOf(edit.replace, index + edit.replace.length) !== -1) {
    throw new Error(`Anchor in ${edit.file} did not occur exactly once.`);
  }
  const updated = current.slice(0, index) + edit.with + current.slice(index + edit.replace.length);
  replaceFileAtomically(target, (temporary) => writeFileSync(temporary, updated));
}

function failedTestLine(test: ObservedTest): string {
  const message = test.messages
    .flatMap((text) => text.split("\n"))
    .find((line) => line.trim().length > 0);
  return message === undefined ? testNameOf(test) : `${testNameOf(test)}: ${message.trim()}`;
}

async function runQuickChecks(
  skill: string,
  runs: readonly Run[],
  worktreeDirectory: string,
  execute: ExecuteCommand,
): Promise<string[]> {
  const problems: string[] = [];
  for (const [index, run] of runs.entries()) {
    const env = cleanEnvironment(
      run.tool === "vitest" || run.tool === "e2e" ? run.seed : undefined,
    );
    const observed = await execute(run, worktreeDirectory, env);
    const { end } = observed;
    if (end.kind !== "exited" || end.code !== 0) {
      const failed = observed.tests.filter(({ state }) => state === "failed").map(failedTestLine);
      const named = withSection(
        `${skill} quick run ${index + 1} ${describeEnd(end)}.`,
        "These tests failed:",
        [...new Set(failed)],
      );
      problems.push(withOutputTail(named, observed));
    }
  }
  return problems;
}

function restoreEditedFiles(
  originals: readonly { target: string; text: string | undefined }[],
): void {
  for (const { target, text } of [...originals].reverse()) {
    if (text === undefined) rmSync(target, { force: true });
    else replaceFileAtomically(target, (temporary) => writeFileSync(temporary, text));
  }
}

async function runBreak(
  skill: string,
  entry: Break,
  worktreeDirectory: string,
  execute: ExecuteCommand,
): Promise<string[]> {
  resetWorktree(worktreeDirectory);
  const originals = entry.edits.map((edit) => {
    const target = mutationTarget(worktreeDirectory, edit.file);
    return {
      target,
      text: existsSync(target) ? readFileSync(target, "utf8") : undefined,
    };
  });
  try {
    for (const edit of entry.edits) {
      applyEdit(worktreeDirectory, edit);
    }
    const problems: string[] = [];
    for (const [index, step] of entry.steps.entries()) {
      const env = cleanEnvironment(
        step.run.tool === "vitest" || step.run.tool === "e2e" ? step.run.seed : undefined,
      );
      const observed = await execute(step.run, worktreeDirectory, env);
      for (const verdict of verdictOf(step.expect, observed)) {
        problems.push(`${skill} break "${entry.name}" step ${index + 1}: ${verdict}`);
      }
    }
    return problems;
  } finally {
    restoreEditedFiles(originals);
  }
}

async function runBreaksInParallel(
  skill: string,
  entries: readonly Break[],
  worktreeDirectories: readonly string[],
  execute: ExecuteCommand,
): Promise<string[]> {
  const problems: string[] = [];
  let next = 0;
  async function worker(worktreeDirectory: string): Promise<void> {
    while (next < entries.length) {
      const entry = entries[next];
      next += 1;
      problems.push(...(await runBreak(skill, entry, worktreeDirectory, execute)));
    }
  }
  const settled = await Promise.allSettled(
    worktreeDirectories.map((directory) => worker(directory)),
  );
  const rejected = settled.find((result) => result.status === "rejected");
  if (rejected !== undefined && rejected.status === "rejected") throw rejected.reason;
  return problems;
}

export async function runSkillChecksInWorktree({
  repoRoot,
  skill,
  checks,
  mode,
  execute = executeNarrowed,
  jobs = 1,
}: RunSkillOptions): Promise<SkillRunResult> {
  if (!Number.isInteger(jobs) || jobs < 1) {
    throw new Error(`jobs must be a positive integer, not ${jobs}.`);
  }
  const parentDirectory = realpathSync(mkdtempSync(join(tmpdir(), "osechi-skill-wt-")));
  const runsBreaks = mode === "all" || mode === "breaks";
  const worktreeCount = runsBreaks ? Math.min(jobs, Math.max(checks.breaks.length, 1)) : 1;
  const worktreeDirectories = Array.from({ length: worktreeCount }, (_, index) =>
    join(parentDirectory, `wt-${index + 1}`),
  );
  const added: string[] = [];
  try {
    let installMs = 0;
    for (const worktreeDirectory of worktreeDirectories) {
      gitIn(repoRoot, ["worktree", "add", "--detach", worktreeDirectory, "HEAD"]);
      added.push(worktreeDirectory);
      installMs = Math.max(installMs, installIfNeeded(worktreeDirectory));
      shareTaskCache(repoRoot, worktreeDirectory);
    }
    const problems: string[] = [];
    const [firstWorktree] = worktreeDirectories;
    if (firstWorktree === undefined) throw new Error("No worktree was created.");
    if (mode === "all" || mode === "run") {
      problems.push(...(await runQuickChecks(skill, checks.run, firstWorktree, execute)));
    }
    if (runsBreaks) {
      problems.push(
        ...(await runBreaksInParallel(skill, checks.breaks, worktreeDirectories, execute)),
      );
    }
    return { skill, ok: problems.length === 0, problems, installMs };
  } finally {
    for (const worktreeDirectory of added.reverse()) {
      removeWorktree(repoRoot, worktreeDirectory);
    }
    rmSync(parentDirectory, { recursive: true, force: true });
  }
}

export function repositoryTree(root: string): CheckTree {
  const tracked = new Set(gitIn(root, ["ls-files"]).split("\n").filter(Boolean));
  return {
    read: (path) => {
      const full = join(root, path);
      return statSync(full, { throwIfNoEntry: false })?.isFile()
        ? readFileSync(full, "utf8")
        : undefined;
    },
    exists: (path) => statSync(join(root, path), { throwIfNoEntry: false }) !== undefined,
    isTracked: (path) => tracked.has(path),
    isVitestTestFile: (path) => /\.(?:test|stories)\.tsx?$/.test(path),
  };
}

function objectIdAtHead(root: string, path: string): string | undefined {
  const run = spawnSync("git", ["rev-parse", "--verify", "--quiet", `HEAD:${path}`], {
    cwd: root,
    env: cleanEnvironment(),
    encoding: "utf8",
  });
  return run.status === 0 ? run.stdout.trim() : undefined;
}

export function coveredDigestForSkill(root: string, skill: string) {
  const text = gitIn(root, ["show", `HEAD:${join(".agents/skills", skill, "SKILL.md")}`]);
  const paths = coveredPathsForDigest(text, root, skill);
  return {
    paths,
    digest: coveredDigest(paths, (path) => objectIdAtHead(root, path)),
  };
}

function hasDirtyPath(root: string, paths: readonly string[]): boolean {
  const run = spawnSync("git", ["status", "--porcelain", "-z", "--", ...paths], {
    cwd: root,
    env: cleanEnvironment(),
    encoding: "utf8",
  });
  if (run.status !== 0) {
    throw new Error(`git status failed in ${root}: ${run.stderr || run.stdout}`);
  }
  return run.stdout.length > 0;
}

export function receiptOfSkillRun(
  root: string,
  skill: string,
  mode: RunMode,
  ok: boolean,
): { receipt?: string; problem?: string } {
  if (!ok || mode === "run") return {};
  const coverage = coveredDigestForSkill(root, skill);
  if (hasDirtyPath(root, coverage.paths)) {
    return {
      problem: `${skill}: a covered path is dirty, so no receipt names HEAD's covered tree.`,
    };
  }
  return { receipt: `${skill} ${coverage.digest}` };
}

export function affectedSkills(root: string, ref: string): string[] {
  const changed = gitIn(root, ["diff", "--name-only", `${ref}...HEAD`])
    .split("\n")
    .filter(Boolean);
  const skillsRoot = join(root, ".agents/skills");
  return readdirSync(skillsRoot)
    .filter((name) => {
      const directory = join(skillsRoot, name);
      const kind = verificationSkillKind(directory);
      if (kind !== "check" && kind !== "formal") return false;
      const skillFile = join(directory, "SKILL.md");
      if (!existsSync(skillFile) || !existsSync(join(directory, "checks.ts"))) return false;
      const text = readFileSync(skillFile, "utf8");
      const covered = coveredEntriesOf(text, root, name);
      return changed.some((file) => covered.some((path) => coversPath(path, file)));
    })
    .sort();
}

function flagValue(argv: readonly string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("-")) throw new Error(`${flag} requires a value.`);
  return value;
}

function affectedRefOf(value: string): string {
  if (value.trim().length === 0) throw new Error("--affected requires a git ref.");
  return value;
}

function jobCountOf(value: string): number {
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error("--jobs requires a positive integer.");
  }
  return Number(value);
}

function parseCliArguments(argv: readonly string[]): {
  readonly skills: string[];
  readonly mode: RunMode;
  readonly affected?: string;
  readonly jobs: number;
} {
  const skills: string[] = [];
  let mode: RunMode = "all";
  let affected: string | undefined;
  let jobs = 1;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index] ?? "";
    if (arg === "--run") mode = "run";
    else if (arg === "--breaks") mode = "breaks";
    else if (arg === "--affected") {
      affected = affectedRefOf(flagValue(argv, index, "--affected"));
      index += 1;
    } else if (arg === "--jobs") {
      jobs = jobCountOf(flagValue(argv, index, "--jobs"));
      index += 1;
    } else if (arg.startsWith("-")) throw new Error(`Unknown flag: ${arg}`);
    else skills.push(arg);
  }
  return { skills, mode, jobs, ...(affected === undefined ? {} : { affected }) };
}

async function runSingleSkill(
  skill: string,
  mode: RunMode,
  tree: CheckTree,
  jobs: number,
): Promise<{ ok: boolean; receipt?: string }> {
  const modulePath = join(repositoryRoot, ".agents/skills", skill, "checks.ts");
  const loaded: unknown = await import(pathToFileURL(modulePath).href);
  const checks: unknown =
    typeof loaded === "object" && loaded !== null ? Reflect.get(loaded, "default") : undefined;
  if (checks === undefined) {
    console.error(`${skill}: ${modulePath} has no default export.`);
    return { ok: false };
  }
  const validated = validateChecks(skill, checks as SkillChecks, tree);
  if (validated.problems.length > 0) {
    console.error(`${skill}: invalid checks.ts:`);
    for (const problem of validated.problems) console.error(`  - ${problem}`);
    return { ok: false };
  }
  const result = await runSkillChecksInWorktree({
    repoRoot: repositoryRoot,
    skill,
    checks: validated.checks,
    mode,
    jobs,
  });
  console.log(`${skill}: ${result.ok ? "PASS" : "FAIL"} (worktree install ${result.installMs}ms)`);
  for (const problem of result.problems) {
    console.error(`  - ${problem.replaceAll("\n", "\n    ")}`);
  }
  const receipt = receiptOfSkillRun(repositoryRoot, skill, mode, result.ok);
  if (receipt.problem !== undefined) console.error(receipt.problem);
  return {
    ok: result.ok && receipt.problem === undefined,
    ...(receipt.receipt === undefined ? {} : { receipt: receipt.receipt }),
  };
}

async function main(): Promise<void> {
  const parsed = parseCliArguments(process.argv.slice(2));
  const selected =
    parsed.affected === undefined ? parsed.skills : affectedSkills(repositoryRoot, parsed.affected);
  if (selected.length === 0) {
    if (parsed.affected !== undefined) {
      console.log("No affected skills with checks.ts.");
      return;
    }
    console.error(
      "Usage: node scripts/run-skill-checks.ts <skill...> [--run | --breaks] [--affected <ref>] [--jobs <n>]",
    );
    process.exit(1);
  }
  const tree = repositoryTree(repositoryRoot);
  let failed = false;
  const receipts: string[] = [];
  for (const skill of selected) {
    const result = await runSingleSkill(skill, parsed.mode, tree, parsed.jobs);
    if (!result.ok) failed = true;
    if (result.receipt !== undefined) receipts.push(result.receipt);
  }
  if (!failed && receipts.length === selected.length) {
    console.log(`${receiptLine}${receipts.join(", ")}`);
  }
  if (failed) process.exitCode = 1;
}

const isEntrypoint =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename);
if (isEntrypoint) {
  await main();
}
