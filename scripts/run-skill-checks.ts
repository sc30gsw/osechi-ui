import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { gitRun } from "#/scripts/git.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  describeEnd,
  importChecks,
  runOfItsLaws,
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
import {
  plansOf,
  tasksOfShard,
  type Shard,
  type SkillJob,
  type SkillPlan,
} from "#/scripts/skill-check-costs.ts";
import { type Receipt, receiptLineOf, shardReceiptLineOf } from "#/scripts/skill-receipt.ts";
import {
  checkSkillNames,
  coveredDigest,
  coveredEntriesOf,
  coveredPathsForDigest,
  coversPath,
} from "#/scripts/verification-skills.ts";
import {
  cleanEnvironment,
  defaultExecute,
  gitIn,
  installIfNeeded,
  removeWorktree,
  resetWorktree,
  seedTaskCache,
  withNarrowedProjects,
  type ExecuteCommand,
} from "#/scripts/worktree-run.ts";

const executeNarrowed: ExecuteCommand = (run, worktreeDirectory, environment) =>
  defaultExecute(withNarrowedProjects(run, worktreeDirectory), worktreeDirectory, environment);

export type RunMode = "all" | "run" | "breaks";

export type SkillRunResult = {
  readonly skill: string;
  readonly ok: boolean;
  readonly problems: readonly string[];
  readonly installMs: number;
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

async function runQuickCheck(
  skill: string,
  run: Run,
  index: number,
  worktreeDirectory: string,
  execute: ExecuteCommand,
): Promise<string[]> {
  const env = cleanEnvironment(run.tool === "vitest" || run.tool === "e2e" ? run.seed : undefined);
  const observed = await execute(run, worktreeDirectory, env);
  const { end } = observed;
  if (end.kind === "exited" && end.code === 0) return [];
  const failed = observed.tests.filter(({ state }) => state === "failed").map(failedTestLine);
  const named = withSection(
    `${skill} quick run ${index + 1} ${describeEnd(end)}.`,
    "These tests failed:",
    [...new Set(failed)],
  );
  return [withOutputTail(named, observed)];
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
      const stepStarted = performance.now();
      const observed = await execute(runOfItsLaws(step), worktreeDirectory, env);
      console.log(
        `check-step-seconds ${JSON.stringify({ skill, break: entry.name, step: index + 1, end: observed.end.kind, seconds: Math.round((performance.now() - stepStarted) / 1000) })}`,
      );
      for (const verdict of verdictOf(step.expect, observed)) {
        problems.push(`${skill} break "${entry.name}" step ${index + 1}: ${verdict}`);
      }
    }
    return problems;
  } finally {
    restoreEditedFiles(originals);
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

type AskedSkill = SkillJob & { readonly shard?: Shard };

export type RunSkillsOptions = {
  readonly repoRoot: string;
  readonly skills: readonly AskedSkill[];
  readonly mode: RunMode;
  readonly execute?: ExecuteCommand;
  readonly jobs?: number;
  readonly besideTests?: boolean;
  readonly planned?: readonly SkillJob[];
  readonly timed?: (skill: string, key: string, seconds: number) => void;
};

type Task = {
  readonly job: number;
  readonly skill: string;
  readonly key: string;
  readonly order: number;
  readonly cost: number;
  readonly quick: boolean;
  readonly run: (worktreeDirectory: string) => Promise<string[]>;
};

function tasksOf(
  { skill, checks }: SkillJob,
  { tasks }: SkillPlan,
  job: number,
  execute: ExecuteCommand,
): Task[] {
  const quickCount = checks.run.length;
  return tasks.map(({ key, order, cost }) => ({
    job,
    skill,
    key,
    order,
    cost,
    quick: order < quickCount,
    run: (worktreeDirectory: string) =>
      order < quickCount
        ? runQuickCheck(skill, checks.run[order] as Run, order, worktreeDirectory, execute)
        : runBreak(skill, checks.breaks[order - quickCount] as Break, worktreeDirectory, execute),
  }));
}

function planOfSkill(
  job: SkillJob,
  planned: readonly SkillJob[] = [job],
  besideTests = false,
): SkillPlan {
  const plan = plansOf(planned, besideTests).find(({ skill }) => skill === job.skill);
  if (plan === undefined) throw new Error(`--planned does not name ${job.skill}.`);
  return plan;
}

export async function runSkillsInWorktrees({
  repoRoot,
  skills,
  mode,
  execute = executeNarrowed,
  jobs = 1,
  besideTests = false,
  planned,
  timed,
}: RunSkillsOptions): Promise<SkillRunResult[]> {
  if (!Number.isInteger(jobs) || jobs < 1) {
    throw new Error(`jobs must be a positive integer, not ${jobs}.`);
  }
  const queue = skills
    .flatMap((job, index) => {
      const plan = planOfSkill(job, planned, besideTests);
      const tasks = tasksOf(job, plan, index, execute);
      return job.shard === undefined ? tasks : tasksOfShard(tasks, job.shard);
    })
    .filter(({ quick }) => mode === "all" || (mode === "run") === quick)
    .sort((left, right) => right.cost - left.cost);
  const runs = queue.filter(({ quick }) => quick);
  const breaks = queue.filter(({ quick }) => !quick);
  const worktreeCount =
    breaks.length > 0 ? Math.min(jobs, breaks.length) : Math.min(1, runs.length);
  const found = skills.map((): string[][] => []);
  const crashed = new Set<number>();
  const parentDirectory = realpathSync(mkdtempSync(join(tmpdir(), "osechi-skill-wt-")));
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
      seedTaskCache(repoRoot, worktreeDirectory);
    }
    async function worker(worktreeDirectory: string, tasks: Task[]): Promise<void> {
      for (let task = tasks.shift(); task !== undefined; task = tasks.shift()) {
        if (crashed.has(task.job)) continue;
        try {
          resetWorktree(worktreeDirectory);
          const started = performance.now();
          found[task.job][task.order] = await task.run(worktreeDirectory);
          timed?.(task.skill, task.key, Math.round((performance.now() - started) / 1000));
        } catch (error) {
          crashed.add(task.job);
          found[task.job][task.order] = [`${task.key} did not run to its end: ${messageOf(error)}`];
        }
      }
    }
    const [first, ...others] = worktreeDirectories;
    if (runs.length > 0) {
      await worker(first, runs);
      for (const other of others) seedTaskCache(first, other);
    }
    await Promise.all(worktreeDirectories.map((directory) => worker(directory, breaks)));
    return skills.map(({ skill }, index) => {
      const problems = found[index].flat();
      return { skill, ok: problems.length === 0, problems, installMs };
    });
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
  const run = gitRun(["rev-parse", "--verify", "--quiet", `HEAD:${path}`], {
    cwd: root,
    env: cleanEnvironment(),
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
  const run = gitRun(["status", "--porcelain", "-z", "--", ...paths], {
    cwd: root,
    env: cleanEnvironment(),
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
): { receipt?: Receipt; problem?: string } {
  if (!ok || mode === "run") return {};
  const coverage = coveredDigestForSkill(root, skill);
  if (hasDirtyPath(root, coverage.paths)) {
    return {
      problem: `${skill}: a covered path is dirty, so no receipt names HEAD's covered tree.`,
    };
  }
  return { receipt: { skill, digest: coverage.digest } };
}

export function affectedSkills(root: string, ref: string): string[] {
  const changed = gitIn(root, ["diff", "--name-only", "--no-renames", `${ref}...HEAD`])
    .split("\n")
    .filter(Boolean);
  return checkSkillNames(root).filter((name) => {
    const skillFile = `.agents/skills/${name}/SKILL.md`;
    if (changed.includes(skillFile)) return true;
    const covered = coveredEntriesOf(readFileSync(join(root, skillFile), "utf8"), root, name);
    return changed.some((file) => covered.some((path) => coversPath(path, file)));
  });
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

export function defaultJobs(): number {
  return Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2)));
}

function jobCountOf(value: string): number {
  if (!/^\d+$/.test(value) || Number(value) < 1) {
    throw new Error("--jobs requires a positive integer.");
  }
  return Number(value);
}

function shardOf(value: string): Shard {
  const match = /^(\d+)\/(\d+)$/.exec(value);
  const index = Number(match?.[1]);
  const count = Number(match?.[2]);
  if (match === null || index < 1 || index > count) {
    throw new Error(`A shard is <index>/<count> with 1 <= index <= count, not ${value}.`);
  }
  return { index, count };
}

type AskedName = { readonly skill: string; readonly shard?: Shard };

export function askedTextOf(skill: string, { index, count }: Shard): string {
  return `${skill}:${index}/${count}`;
}

export function askedNameOf(value: string): AskedName {
  const [skill = "", ...rest] = value.split(":");
  return rest.length === 0 ? { skill } : { skill, shard: shardOf(rest.join(":")) };
}

type CliArguments = {
  readonly skills: readonly AskedName[];
  readonly mode: RunMode;
  readonly affected?: string;
  readonly jobs: number;
  readonly besideTests: boolean;
  readonly planned?: readonly string[];
};

const switches = new Map<string, Partial<CliArguments>>([
  ["--run", { mode: "run" }],
  ["--breaks", { mode: "breaks" }],
  ["--beside-tests", { besideTests: true }],
]);

const valued = new Map<string, (value: string) => Partial<CliArguments>>([
  ["--affected", (value) => ({ affected: affectedRefOf(value) })],
  ["--jobs", (value) => ({ jobs: jobCountOf(value) })],
  ["--planned", (value) => ({ planned: value.split(",").filter(Boolean) })],
]);

function parseCliArguments(argv: readonly string[]): CliArguments {
  const skills: AskedName[] = [];
  let given: Partial<CliArguments> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index] ?? "";
    const read = valued.get(arg);
    const switched = switches.get(arg);
    if (read !== undefined) {
      given = { ...given, ...read(flagValue(argv, index, arg)) };
      index += 1;
    } else if (switched !== undefined) given = { ...given, ...switched };
    else if (arg.startsWith("-")) throw new Error(`Unknown flag: ${arg}`);
    else skills.push(askedNameOf(arg));
  }
  if (given.affected !== undefined && (given.planned !== undefined || skills.length > 0)) {
    throw new Error("--affected names the skills itself, so it takes no skill and no --planned.");
  }
  if (given.planned !== undefined && skills.some(({ shard }) => shard === undefined)) {
    throw new Error(
      "--planned takes each skill as <skill>:<index>/<count>, because only a shard's receipt names the shared runs it leaves out.",
    );
  }
  return { mode: "all", jobs: defaultJobs(), besideTests: false, ...given, skills };
}

async function loadSkillJob(
  { skill, shard }: AskedName,
  tree: CheckTree,
): Promise<AskedSkill | undefined> {
  let checks: SkillChecks;
  try {
    checks = await importChecks(repositoryRoot, skill);
  } catch (error) {
    console.error(messageOf(error));
    return undefined;
  }
  const validated = validateChecks(skill, checks, tree);
  if (validated.problems.length > 0) {
    console.error(`${skill}: invalid checks.ts:`);
    for (const problem of validated.problems) console.error(`  - ${problem}`);
    return undefined;
  }
  return { skill, checks: validated.checks, ...(shard === undefined ? {} : { shard }) };
}

function reportOf(result: SkillRunResult, mode: RunMode): { ok: boolean; receipt?: Receipt } {
  console.log(
    `${result.skill}: ${result.ok ? "PASS" : "FAIL"} (worktree install ${result.installMs}ms)`,
  );
  for (const problem of result.problems) {
    console.error(`  - ${problem.replaceAll("\n", "\n    ")}`);
  }
  const receipt = receiptOfSkillRun(repositoryRoot, result.skill, mode, result.ok);
  if (receipt.problem !== undefined) console.error(receipt.problem);
  return {
    ok: result.ok && receipt.problem === undefined,
    ...(receipt.receipt === undefined ? {} : { receipt: receipt.receipt }),
  };
}

async function plannedJobOf(skill: string): Promise<SkillJob> {
  return { skill, checks: await importChecks(repositoryRoot, skill) };
}

type Outcome = {
  readonly receipt?: Receipt;
  readonly shard?: Shard;
  readonly needs: readonly string[];
};

export function receiptLinesOf(outcomes: readonly Outcome[]): string[] {
  const shardLines = outcomes.flatMap(({ receipt, shard, needs }) =>
    receipt === undefined || shard === undefined ? [] : [shardReceiptLineOf(shard, receipt, needs)],
  );
  const whole = outcomes.filter(({ shard }) => shard === undefined);
  const receipts = whole.flatMap(({ receipt }) => receipt ?? []);
  return whole.length > 0 && receipts.length === whole.length
    ? [...shardLines, receiptLineOf(receipts)]
    : shardLines;
}

async function main(): Promise<void> {
  const parsed = parseCliArguments(process.argv.slice(2));
  const selected =
    parsed.affected === undefined
      ? parsed.skills
      : affectedSkills(repositoryRoot, parsed.affected).map((skill) => ({ skill }));
  if (selected.length === 0) {
    if (parsed.affected !== undefined) {
      console.log("No affected skills with checks.ts.");
      return;
    }
    console.error(
      "Usage: node scripts/run-skill-checks.ts <skill[:<index>/<count>]...> [--run | --breaks] [--beside-tests] [--affected <ref>] [--jobs <n>] [--planned <skill,...>]",
    );
    process.exit(1);
  }
  const tree = repositoryTree(repositoryRoot);
  const loaded = await Promise.all(selected.map((skill) => loadSkillJob(skill, tree)));
  const skills = loaded.filter((job): job is AskedSkill => job !== undefined);
  const planned = parsed.planned && (await Promise.all(parsed.planned.map(plannedJobOf)));
  const results = await runSkillsInWorktrees({
    repoRoot: repositoryRoot,
    skills,
    mode: parsed.mode,
    jobs: parsed.jobs,
    besideTests: parsed.besideTests,
    timed: (skill, key, seconds) =>
      console.log(`check-seconds ${JSON.stringify({ skill, key, seconds })}`),
    ...(planned === undefined ? {} : { planned }),
  });
  const reports = results.map((result) => reportOf(result, parsed.mode));
  const failed = skills.length !== selected.length || reports.some(({ ok }) => !ok);
  const lines = receiptLinesOf(
    skills.map((job, index) => ({
      ...job,
      ...reports[index],
      needs: planOfSkill(job, planned, parsed.besideTests).needs,
    })),
  );
  for (const line of lines) console.log(line);
  if (failed) process.exitCode = 1;
}

const isEntrypoint =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename);
if (isEntrypoint) {
  await main();
}
