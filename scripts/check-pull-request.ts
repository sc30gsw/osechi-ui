import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { git, gitRun } from "#/scripts/git.ts";
import { type Base, baseNamed, fetchBase } from "#/scripts/pull-request-check/base.ts";
import {
  type Execute,
  executeIn,
  type FailedOnBase,
  failedOnBaseIn,
} from "#/scripts/pull-request-check/execute.ts";
import {
  type Earlier,
  keep,
  keepOnlyStoryRecords,
  keepPassed,
  lastPassed,
  type PassedFiles,
  storyRecordsOf,
} from "#/scripts/pull-request-check/kept.ts";
import {
  type Check,
  checksFor,
  e2eLeftToTheDailyRun,
  filesReached,
  narrowed,
  onlyOnSource,
  repeatsOnSource,
  sharedIn,
} from "#/scripts/pull-request-check/plan.ts";
import { isPlayedByComponent } from "#/scripts/pull-request-check/components.ts";
import { factsOf, unreachedIn } from "#/scripts/pull-request-check/reads.ts";
import {
  type Checkout,
  dirtyProblems,
  filesPassedIn,
  isBranchName,
  type KnownRed,
  problemsOf,
  recordIn,
  recordOf,
  recordProblems,
  type Seen,
} from "#/scripts/pull-request-check/record.ts";
import { storySpec } from "#/scripts/fails-first.ts";
import { changedSince } from "#/scripts/story-spec-affected.ts";
import { installIfNeeded } from "#/scripts/worktree-run.ts";

type Problems = readonly string[];
type Machine = { readonly execute: Execute; readonly failedOnBase: FailedOnBase };

const usage =
  "usage: check-pull-request.ts related [--base <branch>] [--remote <remote>] | repeated";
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

function planFrom(cwd: string, branchedAt: string) {
  const changed = changedSince(branchedAt, cwd);
  const facts = factsOf(cwd, branchedAt, changed);
  for (const { file, reached } of sharedIn(facts))
    say(`shared code: ${reached.length} of ${facts.parts.size} public modules read ${file}.`);
  for (const file of e2eLeftToTheDailyRun(facts))
    say(`related e2e: ${file} is reached and does not run here. The daily run on main plays it.`);
  const checks = checksFor(facts);
  const sharesItsComponents = ({ id, files }: Check) =>
    (id === "node tests" || id === "related tests") &&
    files.some((file) => isPlayedByComponent(readFileSync(join(cwd, file), "utf8")));
  const unreachedComponents = checks.some(sharesItsComponents)
    ? unreachedIn(cwd, branchedAt, changed)
    : [];
  if (unreachedComponents.length === 0) return { changed, plan: checks };
  say(`related tests: ${unreachedComponents.length} components are not reached.`);
  return {
    changed,
    plan: checks.map((check) =>
      sharesItsComponents(check) ? { ...check, unreachedComponents } : check,
    ),
  };
}

function stillPassed(cwd: string, earlier: Earlier, head: string): PassedFiles {
  const reached = filesReached(factsOf(cwd, earlier.head, changedSince(earlier.head, cwd)));
  const passed: PassedFiles = Object.fromEntries(
    Object.entries(earlier.passed).map(([id, files]) => [
      id,
      narrowed.has(id) ? files.filter((file) => !reached.has(file)) : [],
    ]),
  );
  const played = (["changed stories", "story spec"] as const).map(
    (id) => [id, passed[id] ?? []] as const,
  );
  const stories = [...new Set(played.flatMap(([, files]) => files))].filter(
    (file) => file !== storySpec,
  );
  const recorded = keepOnlyStoryRecords(cwd, { from: earlier.head, to: head }, stories);
  const withRecords = played.map(([id, files]) => {
    const own = files.filter((file) => recorded.includes(file));
    return [id, own.length === files.filter((file) => file !== storySpec).length ? files : own];
  });
  return { ...passed, ...Object.fromEntries(withRecords) };
}

function reusing(execute: Execute, cwd: string): Execute {
  const { head } = checkoutAt(cwd);
  const isUnchanged = () => {
    const now = checkoutAt(cwd);
    return now.head === head && now.dirty.length === 0;
  };
  const earlier = lastPassed(cwd);
  const before = earlier === undefined ? {} : stillPassed(cwd, earlier, head);
  let passed = before;
  keepPassed(cwd, head, passed);
  return async (check) => {
    const playedEarly =
      check.id === "story spec"
        ? (passed["changed stories"] ?? []).filter((file) => file !== storySpec)
        : [];
    const kept = [...new Set([...(before[check.id] ?? []), ...playedEarly])].filter((file) =>
      check.files.includes(file),
    );
    const files = check.files.filter((file) => !kept.includes(file));
    if (kept.length > 0)
      say(`${check.id}: ${kept.length} files passed before and are not reached.`);
    if (kept.length > 0 && files.length === 0)
      return { check, exit: 0, tests: [], passedBefore: kept };
    const ended = await execute({ ...check, files });
    if (narrowed.has(check.id) && isUnchanged()) {
      passed = {
        ...passed,
        [check.id]: [
          ...kept,
          ...filesPassedIn({ ...ended, check: { ...check, files } }).filter(
            (file) =>
              check.unreachedComponents === undefined ||
              !isPlayedByComponent(readFileSync(join(cwd, file), "utf8")),
          ),
        ],
      };
      keepPassed(cwd, head, passed);
    }
    return { ...ended, check, passedBefore: kept };
  };
}

async function seenOf(
  plan: readonly Check[],
  execute: Execute,
  known: KnownRed[],
  failedOnBase: FailedOnBase,
  changed: readonly string[],
): Promise<Seen[]> {
  const seen: Seen[] = [];
  for (const check of plan) {
    say(`running ${check.id}${check.files.length === 0 ? "" : `, ${check.files.length} files`}`);
    const ended = await execute(check);
    seen.push(ended);
    const failed = [
      ...new Set(ended.tests.filter(({ state }) => state === "failed").map(({ file }) => file)),
    ];
    if (failed.length > 0 && !failed.some((file) => changed.includes(file))) {
      say(`running ${failed.length} failed files again on the base`);
      known.push(...(await failedOnBase(check, failed)));
    }
    if (problemsOf(ended, known).length > 0) break;
  }
  return seen;
}

export async function checkRelated(
  cwd: string,
  base: Base,
  { execute, failedOnBase }: Machine,
): Promise<Problems> {
  const before = checkoutAt(cwd);
  const dirty = dirtyProblems(before);
  if (dirty.length > 0) return dirty;
  fetchBase(cwd, base);
  const branchedAt = git(["merge-base", base.ref, "HEAD"], { cwd }).trim();
  const { changed, plan } = planFrom(cwd, branchedAt);
  const known: KnownRed[] = [];
  const here = plan.filter(({ id }) => id !== onlyOnSource);
  const seen = await seenOf(here, reusing(execute, cwd), known, failedOnBase, changed);
  const made = recordOf({
    before,
    after: checkoutAt(cwd),
    base: base.name,
    branchedAt,
    seen,
    redOnBase: known,
  });
  if (made.kind === "refused") return made.reasons;
  keep(cwd, made.record);
  return [];
}

export async function repeatOnSource(
  cwd: string,
  text: string,
  machineAgainst: (base: Base) => Machine,
): Promise<Problems> {
  const record = recordIn(text);
  if (record === undefined)
    return ["The run holds no record. Start it with node scripts/open-checked-pull-request.ts."];
  const base = baseNamed(record.base, "source");
  fetchBase(cwd, base);
  const { branchedAt } = record;
  const isIn = (ref: string) =>
    gitRun(["merge-base", "--is-ancestor", branchedAt, ref], { cwd }).status === 0;
  if (!isIn("HEAD") || !isIn(base.ref))
    return [`The record compares with ${branchedAt}, which ${base.name} or this branch lacks.`];
  const { changed, plan } = planFrom(cwd, branchedAt);
  const problems = recordProblems(record, { head: checkoutAt(cwd).head, plan, changed });
  if (problems.length > 0) return problems;
  const merged = gitRun([...merger, "merge", "--quiet", "--no-edit", base.ref], { cwd });
  if (merged.status !== 0)
    return [`The branch does not merge with ${base.name}:\n${merged.stdout}`];
  const again = plan
    .filter((check) => repeatsOnSource(check, changed))
    .map(({ id, files }) => ({
      id,
      files: files.filter((file) => changed.includes(file) || existsSync(join(cwd, file))),
    }))
    .filter(({ id, files }) => id === "static" || files.length > 0);
  const { execute, failedOnBase } = machineAgainst(base);
  const known: KnownRed[] = [];
  const seen = await seenOf(again, execute, known, failedOnBase, changed);
  return seen.flatMap((each) => problemsOf(each, known));
}

function machineIn(cwd: string, { ref }: Base, records?: string): Machine {
  return { execute: executeIn(cwd, ref, records), failedOnBase: failedOnBaseIn(cwd, ref) };
}

async function run(args: string[]): Promise<Problems> {
  const cwd = process.cwd();
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      base: { type: "string", default: "main" },
      remote: { type: "string", default: "source" },
    },
  });
  if (positionals.join(" ") === "related") {
    if (!isBranchName(values.base)) return [`${values.base} is no branch this can compare with.`];
    const base = baseNamed(values.base, values.remote);
    const records = storyRecordsOf(cwd, checkoutAt(cwd).head);
    return checkRelated(cwd, base, machineIn(cwd, base, records));
  }
  if (positionals.join(" ") !== "repeated") return [usage];
  return repeatOnSource(cwd, process.env.RECORD ?? "", (base) => {
    installIfNeeded(cwd);
    return machineIn(cwd, base);
  });
}

if (import.meta.main) {
  const problems = await run(process.argv.slice(2));
  for (const problem of problems) process.stderr.write(`red: ${problem}\n`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
