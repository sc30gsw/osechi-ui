import { parseArgs } from "node:util";
import { git, gitRun, pathsIn } from "#/scripts/git.ts";
import { type Base, baseNamed, fetchBase } from "#/scripts/pull-request-check/base.ts";
import {
  type Execute,
  executeIn,
  type FailedOnBase,
  failedOnBaseIn,
} from "#/scripts/pull-request-check/execute.ts";
import { keep } from "#/scripts/pull-request-check/kept.ts";
import {
  type Check,
  planOf,
  repeatedOnSource,
  sharedIn,
} from "#/scripts/pull-request-check/plan.ts";
import { factsOf } from "#/scripts/pull-request-check/reads.ts";
import {
  type Checkout,
  dirtyProblems,
  type KnownRed,
  problemsOf,
  recordIn,
  recordOf,
  recordProblems,
  repeatProblems,
  type Seen,
} from "#/scripts/pull-request-check/record.ts";
import { installIfNeeded } from "#/scripts/worktree-run.ts";

type Problems = readonly string[];

const usage = "usage: check-pull-request.ts related [--base <branch>] | repeated";
const merger = ["-c", "user.name=pull-request-check", "-c", "user.email=ci@example.invalid"];

function say(line: string): void {
  process.stdout.write(`${line}\n`);
}

function checkoutAt(cwd: string): Checkout {
  return {
    head: git(["rev-parse", "HEAD"], { cwd }).trim(),
    dirty: git(["status", "--porcelain"], { cwd }).split("\n").filter(Boolean),
  };
}

function changedAt(cwd: string, { ref }: Base): readonly string[] {
  return pathsIn(git(["diff", "--name-only", "--no-renames", "-z", `${ref}...HEAD`], { cwd }));
}

function planAt(cwd: string, base: Base): readonly Check[] {
  const facts = factsOf(cwd, base.ref, changedAt(cwd, base));
  for (const { file, reached } of sharedIn(facts))
    say(`shared code: ${reached.length} of ${facts.parts.size} public modules read ${file}.`);
  return planOf(facts);
}

async function seenOf(
  plan: readonly Check[],
  execute: Execute,
  known: KnownRed[],
  failedOnBase?: FailedOnBase,
): Promise<Seen[]> {
  const seen: Seen[] = [];
  for (const check of plan) {
    say(`running ${check.id}${check.files.length === 0 ? "" : `, ${check.files.length} files`}`);
    const ended = await execute(check);
    seen.push(ended);
    const failed = new Set(
      ended.tests.filter(({ state }) => state === "failed").map(({ file }) => file),
    );
    if (failedOnBase !== undefined && failed.size > 0) {
      say(`running ${failed.size} failed files again on the base`);
      known.push(...(await failedOnBase(check, [...failed])));
    }
    if (problemsOf(ended, known).length > 0) break;
  }
  return seen;
}

export async function checkRelated(
  cwd: string,
  base: Base,
  { execute, failedOnBase }: { readonly execute: Execute; readonly failedOnBase: FailedOnBase },
): Promise<Problems> {
  const before = checkoutAt(cwd);
  const dirty = dirtyProblems(before);
  if (dirty.length > 0) return dirty;
  fetchBase(cwd, base);
  const plan = planAt(cwd, base);
  const known: KnownRed[] = [];
  const seen = await seenOf(plan, execute, known, failedOnBase);
  const made = recordOf({
    before,
    after: checkoutAt(cwd),
    base: base.name,
    plan,
    seen,
    redOnBase: known.filter(({ file }) => !changedAt(cwd, base).includes(file)),
  });
  if (made.kind === "refused") return made.reasons;
  keep(cwd, made.record);
  return [];
}

export async function repeatOnSource(
  cwd: string,
  text: string,
  executeAgainst: (base: Base) => Execute,
): Promise<Problems> {
  const record = recordIn(text);
  if (record === undefined)
    return ["The run holds no record. Start it with node scripts/open-checked-pull-request.ts."];
  const base = baseNamed(record.base);
  fetchBase(cwd, base);
  const plan = planAt(cwd, base);
  const changed = changedAt(cwd, base);
  const problems = recordProblems(record, { head: checkoutAt(cwd).head, plan, changed });
  if (problems.length > 0) return problems;
  const merged = gitRun([...merger, "merge", "--quiet", "--no-edit", base.ref], { cwd });
  if (merged.status !== 0)
    return [`The branch does not merge with ${base.name}:\n${merged.stdout}`];
  const again = plan.filter(({ id }) => repeatedOnSource.has(id));
  return repeatProblems(
    record,
    plan,
    await seenOf(again, executeAgainst(base), [...record.redOnBase]),
  );
}

async function run(args: string[]): Promise<Problems> {
  const cwd = process.cwd();
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { base: { type: "string", default: "main" } },
  });
  if (positionals.join(" ") === "related") {
    const base = baseNamed(values.base);
    return checkRelated(cwd, base, {
      execute: executeIn(cwd, base.ref),
      failedOnBase: failedOnBaseIn(cwd, base.ref),
    });
  }
  if (positionals.join(" ") !== "repeated") return [usage];
  return repeatOnSource(cwd, process.env.RECORD ?? "", ({ ref }) => {
    installIfNeeded(cwd);
    return executeIn(cwd, ref);
  });
}

if (import.meta.main) {
  const problems = await run(process.argv.slice(2));
  for (const problem of problems) process.stderr.write(`red: ${problem}\n`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
