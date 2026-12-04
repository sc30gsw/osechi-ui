import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findingOf, planOf, type RunPlan, type Trial } from "#/scripts/fails-first.ts";
import { isFix, type Commit } from "#/scripts/fixes-carry-tests.ts";
import { commitsBetween, git } from "#/scripts/git.ts";
import type { Observed } from "#/scripts/skill-checks.ts";
import {
  cleanEnvironment,
  defaultExecute,
  installIfNeeded,
  removeWorktree,
  resetWorktree,
} from "#/scripts/worktree-run.ts";

const usage = "usage: check-fails-first.ts <base commit> <head commit>";

function fixCommitsBetween(base: string, head: string): Commit[] {
  return commitsBetween(base, head)
    .filter(({ subject, parents }) => parents.length < 2 && isFix(subject))
    .reverse();
}

async function runIn(tree: string, { tests }: RunPlan): Promise<Observed> {
  try {
    installIfNeeded(tree);
  } catch (error) {
    return { exit: 1, infrastructureFailure: true, output: String(error), tests: [] };
  }
  return defaultExecute(
    { tool: "vitest", files: tests, passWithNoTests: true },
    tree,
    cleanEnvironment(),
  );
}

function checkOut(tree: string, ref: string): void {
  resetWorktree(tree);
  git(["-C", tree, "checkout", "--quiet", "--detach", ref]);
}

async function trialOf(tree: string, sha: string, plan: RunPlan): Promise<Trial> {
  checkOut(tree, sha);
  const atCommit = await runIn(tree, plan);
  checkOut(tree, `${sha}^`);
  git([
    "-C",
    tree,
    "restore",
    `--source=${sha}`,
    "--staged",
    "--worktree",
    "--",
    ...plan.verification,
  ]);
  return { atCommit, onParent: await runIn(tree, plan) };
}

const [base, head, ...extra] = process.argv.slice(2);
if (base === undefined || head === undefined || extra.length > 0) {
  console.error(usage);
  process.exit(2);
}
const tree = realpathSync(mkdtempSync(join(tmpdir(), "solix-fails-first-")));
let problems = 0;
try {
  git(["worktree", "add", "--quiet", "--detach", tree, head]);
  for (const commit of fixCommitsBetween(base, head)) {
    const named = `${commit.sha.slice(0, 7)} "${commit.subject}"`;
    const plan = planOf(commit);
    if (plan.kind === "skip") {
      console.log(`${named}: skipped, because ${plan.reason}.`);
      continue;
    }
    const { ok, line } = findingOf(named, plan, await trialOf(tree, commit.sha, plan));
    if (ok) {
      console.log(line);
    } else {
      problems += 1;
      console.error(line);
    }
  }
} finally {
  removeWorktree(process.cwd(), tree);
  rmSync(tree, { recursive: true, force: true });
}
process.exit(problems === 0 ? 0 : 1);
