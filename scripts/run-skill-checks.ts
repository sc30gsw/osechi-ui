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
  parseVitestJsonReport,
  validateChecks,
  verdictOf,
  type Break,
  type CheckTree,
  type Edit,
  type Observed,
  type Run,
  type SkillChecks,
} from "#/scripts/skill-checks.ts";
import {
  coveredPathsOf,
  coversPath,
  diffPathsOf,
  verificationSkillKind,
} from "#/scripts/verification-skills.ts";

export type RunMode = "all" | "run" | "breaks";

export type SkillRunResult = {
  readonly skill: string;
  readonly ok: boolean;
  readonly problems: readonly string[];
  readonly installMs: number;
};

export type ExecuteCommand = (
  run: Run,
  worktreeDirectory: string,
  environment: NodeJS.ProcessEnv,
) => Observed;

export type RunSkillOptions = {
  readonly repoRoot: string;
  readonly skill: string;
  readonly checks: SkillChecks;
  readonly mode: RunMode;
  readonly execute?: ExecuteCommand;
};

const defaultTimeoutMs = 300_000;

function cleanEnvironment(seed?: number): NodeJS.ProcessEnv {
  const entries = Object.entries(process.env).filter(
    ([key]) =>
      !key.startsWith("GIT_") && key !== "SOLIX_PACKAGES_BUILT" && key !== "SOLIX_PROPERTY_SEED",
  );
  const env: NodeJS.ProcessEnv = Object.fromEntries(entries);
  if (seed !== undefined) {
    env.SOLIX_PROPERTY_SEED = String(seed);
  }
  return env;
}

function git(cwd: string, args: readonly string[]): string {
  const result = spawnSync("git", args, { cwd, env: cleanEnvironment(), encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed in ${cwd}: ${result.stderr || result.stdout}`);
  }
  return result.stdout;
}

function vpBinaryIn(worktreeDirectory: string): string {
  const local = join(worktreeDirectory, "node_modules/.bin/vp");
  return existsSync(local) ? local : "vp";
}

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

function runCommand(
  command: string,
  args: readonly string[],
  cwd: string,
  env: NodeJS.ProcessEnv,
  timeoutMs: number,
): { readonly status: number | null; readonly timedOut: boolean; readonly output: string } {
  const result = spawnSync(command, args, {
    cwd,
    env,
    encoding: "utf8",
    timeout: timeoutMs,
    maxBuffer: 32 * 1024 * 1024,
  });
  const timedOut =
    result.error !== undefined && "code" in result.error && result.error.code === "ETIMEDOUT";
  const spawnMessage = result.error === undefined ? "" : `\n${result.error.message}`;
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}${spawnMessage}`;
  return { status: timedOut ? null : result.status, timedOut, output };
}

function runE2eWithBuild(
  vp: string,
  run: Extract<Run, { readonly tool: "e2e" }>,
  worktreeDirectory: string,
  env: NodeJS.ProcessEnv,
  timeoutMs: number,
): Observed {
  const build = runCommand(vp, ["run", "build:packages"], worktreeDirectory, env, timeoutMs);
  if (build.timedOut || build.status !== 0) {
    return {
      exit: build.status,
      timedOut: build.timedOut,
      diagnosticRun: true,
      infrastructureFailure: true,
      output: build.output,
      tests: [],
    };
  }
  const args = ["run", "e2e", "run", ...run.files];
  if (run.target !== undefined) args.push("--target", run.target);
  if (run.grep !== undefined) args.push("--grep", run.grep);
  const { status, timedOut, output } = runCommand(vp, args, worktreeDirectory, env, timeoutMs);
  return {
    exit: status,
    timedOut,
    diagnosticRun: true,
    infrastructureFailure: status !== 0 && status !== 1,
    output,
    tests: [],
  };
}

function defaultExecute(run: Run, worktreeDirectory: string, env: NodeJS.ProcessEnv): Observed {
  const timeoutMs = run.timeoutMs ?? defaultTimeoutMs;
  const vp = vpBinaryIn(worktreeDirectory);
  if (run.tool === "check") {
    const { status, timedOut, output } = runCommand(
      vp,
      ["check", "--deny-warnings"],
      worktreeDirectory,
      env,
      timeoutMs,
    );
    return { exit: status, timedOut, diagnosticRun: true, output, tests: [] };
  }
  if (run.tool === "tla-ts") {
    const { status, timedOut, output } = runCommand(
      vp,
      ["exec", "tla-ts", "-noGenerateSpecTE", run.model],
      worktreeDirectory,
      env,
      timeoutMs,
    );
    return { exit: status, timedOut, diagnosticRun: true, output, tests: [] };
  }
  if (run.tool === "e2e") {
    return runE2eWithBuild(vp, run, worktreeDirectory, env, timeoutMs);
  }
  const reportDirectory = mkdtempSync(join(tmpdir(), "solix-skill-report-"));
  const reportFile = join(reportDirectory, "vitest.json");
  try {
    const args = ["test", "run", "--reporter=json", `--outputFile=${reportFile}`];
    for (const project of run.projects ?? []) args.push("--project", project);
    args.push(...run.files);
    const { status, timedOut, output } = runCommand(vp, args, worktreeDirectory, env, timeoutMs);
    const tests =
      !timedOut && existsSync(reportFile)
        ? parseVitestJsonReport(readFileSync(reportFile, "utf8"), worktreeDirectory)
        : [];
    return { exit: status, timedOut, output, tests };
  } finally {
    rmSync(reportDirectory, { recursive: true, force: true });
  }
}

function resetWorktree(worktreeDirectory: string): void {
  git(worktreeDirectory, ["reset", "--hard", "HEAD"]);
  git(worktreeDirectory, ["clean", "-fdx", "-e", "node_modules"]);
}

function installIfNeeded(worktreeDirectory: string): number {
  if (!existsSync(join(worktreeDirectory, "pnpm-lock.yaml"))) return 0;
  const started = Date.now();
  const result = spawnSync("pnpm", ["install", "--offline", "--frozen-lockfile"], {
    cwd: worktreeDirectory,
    env: cleanEnvironment(),
    encoding: "utf8",
    timeout: 120_000,
  });
  if (result.status !== 0) {
    throw new Error(`pnpm install failed in worktree: ${result.stderr || result.stdout}`);
  }
  return Date.now() - started;
}

function runQuickChecks(
  skill: string,
  runs: readonly Run[],
  worktreeDirectory: string,
  execute: ExecuteCommand,
): string[] {
  const problems: string[] = [];
  for (const [index, run] of runs.entries()) {
    const env = cleanEnvironment(run.tool === "vitest" ? run.seed : undefined);
    const observed = execute(run, worktreeDirectory, env);
    if (observed.timedOut || observed.exit !== 0) {
      problems.push(`${skill} quick run ${index + 1} failed (exit ${observed.exit}).`);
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

function runBreak(
  skill: string,
  entry: Break,
  worktreeDirectory: string,
  execute: ExecuteCommand,
): string[] {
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
      const env = cleanEnvironment(step.run.tool === "vitest" ? step.run.seed : undefined);
      const observed = execute(step.run, worktreeDirectory, env);
      for (const verdict of verdictOf(step.expect, observed)) {
        problems.push(`${skill} break "${entry.name}" step ${index + 1}: ${verdict}`);
      }
    }
    return problems;
  } finally {
    restoreEditedFiles(originals);
  }
}

export function runSkillChecksInWorktree({
  repoRoot,
  skill,
  checks,
  mode,
  execute = defaultExecute,
}: RunSkillOptions): SkillRunResult {
  const parentDirectory = realpathSync(mkdtempSync(join(tmpdir(), "solix-skill-wt-")));
  const worktreeDirectory = join(parentDirectory, "wt");
  let worktreeAdded = false;
  try {
    git(repoRoot, ["worktree", "add", "--detach", worktreeDirectory, "HEAD"]);
    worktreeAdded = true;
    const installMs = installIfNeeded(worktreeDirectory);
    const problems: string[] = [];
    if (mode === "all" || mode === "run") {
      problems.push(...runQuickChecks(skill, checks.run, worktreeDirectory, execute));
    }
    if (mode === "all" || mode === "breaks") {
      for (const entry of checks.breaks) {
        problems.push(...runBreak(skill, entry, worktreeDirectory, execute));
      }
    }
    return { skill, ok: problems.length === 0, problems, installMs };
  } finally {
    if (worktreeAdded) {
      spawnSync("git", ["worktree", "remove", "--force", worktreeDirectory], {
        cwd: repoRoot,
        env: cleanEnvironment(),
      });
    }
    rmSync(parentDirectory, { recursive: true, force: true });
  }
}

export function repositoryTree(root: string): CheckTree {
  const tracked = new Set(git(root, ["ls-files"]).split("\n").filter(Boolean));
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

function affectedSkills(root: string, ref: string): string[] {
  const changed = git(root, ["diff", "--name-only", `${ref}..HEAD`])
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
      const covered = [...new Set([...diffPathsOf(text), ...coveredPathsOf(text, root)])];
      return changed.some((file) => covered.some((path) => coversPath(path, file)));
    })
    .sort();
}

function parseCliArguments(argv: readonly string[]): {
  readonly skills: string[];
  readonly mode: RunMode;
  readonly affected?: string;
} {
  const skills: string[] = [];
  let mode: RunMode = "all";
  let affected: string | undefined;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index] ?? "";
    if (arg === "--run") mode = "run";
    else if (arg === "--breaks") mode = "breaks";
    else if (arg === "--affected") {
      const ref = argv[index + 1];
      if (ref === undefined || ref.trim().length === 0 || ref.startsWith("-")) {
        throw new Error("--affected requires a git ref.");
      }
      affected = ref;
      index += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    } else {
      skills.push(arg);
    }
  }
  return { skills, mode, ...(affected === undefined ? {} : { affected }) };
}

async function runSingleSkill(skill: string, mode: RunMode, tree: CheckTree): Promise<boolean> {
  const modulePath = join(repositoryRoot, ".agents/skills", skill, "checks.ts");
  const loaded: unknown = await import(pathToFileURL(modulePath).href);
  const checks: unknown =
    typeof loaded === "object" && loaded !== null ? Reflect.get(loaded, "default") : undefined;
  if (checks === undefined) {
    console.error(`${skill}: ${modulePath} has no default export.`);
    return false;
  }
  const validated = validateChecks(skill, checks as SkillChecks, tree);
  if (validated.problems.length > 0) {
    console.error(`${skill}: invalid checks.ts:`);
    for (const problem of validated.problems) console.error(`  - ${problem}`);
    return false;
  }
  const result = runSkillChecksInWorktree({
    repoRoot: repositoryRoot,
    skill,
    checks: validated.checks,
    mode,
  });
  console.log(`${skill}: ${result.ok ? "PASS" : "FAIL"} (worktree install ${result.installMs}ms)`);
  for (const problem of result.problems) console.error(`  - ${problem}`);
  return result.ok;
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
      "Usage: node scripts/run-skill-checks.ts <skill...> [--run | --breaks] [--affected <ref>]",
    );
    process.exit(1);
  }
  const tree = repositoryTree(repositoryRoot);
  let failed = false;
  for (const skill of selected) {
    if (!(await runSingleSkill(skill, parsed.mode, tree))) failed = true;
  }
  if (failed) process.exit(1);
}

const isEntrypoint =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename);
if (isEntrypoint) {
  await main();
}
