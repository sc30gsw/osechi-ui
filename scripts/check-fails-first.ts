import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  commitFindingOf,
  parentFindingOf,
  planOf,
  type Finding,
  type RunPlan,
} from "#/scripts/fails-first.ts";
import { nonMergeFixesBetween } from "#/scripts/fixes-carry-tests.ts";
import { type Commit, git, pathsIn } from "#/scripts/git.ts";
import type { Observed } from "#/scripts/skill-checks.ts";
import {
  cleanEnvironment,
  defaultExecute,
  installIfNeeded,
  installBrowsersIn,
  removeWorktree,
  resetWorktree,
  withTheTreesOwnBin,
} from "#/scripts/worktree-run.ts";

const usage = "usage: check-fails-first.ts <base commit> <head commit> [<default branch>]";
const treePrefix = "osechi-fails-first-";
const treeOfAProcess = new RegExp(`/${treePrefix}(\\d+)-[^/]*$`);

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return Reflect.get(Object(error), "code") !== "ESRCH";
  }
}

function removeTreesOfEndedChecks(): void {
  for (const line of git(["worktree", "list", "--porcelain"]).split("\n")) {
    const tree = line.startsWith("worktree ") ? line.slice("worktree ".length) : "";
    const pid = treeOfAProcess.exec(tree)?.[1];
    if (pid === undefined || isRunning(Number(pid))) continue;
    removeWorktree(process.cwd(), tree);
    rmSync(tree, { recursive: true, force: true });
  }
}

async function runIn(tree: string, { tests }: RunPlan): Promise<Observed> {
  try {
    installIfNeeded(tree);
    installBrowsersIn(tree);
    const environment = withTheTreesOwnBin(cleanEnvironment(), tree);
    return defaultExecute(
      { tool: "vitest", files: tests, passWithNoTests: true },
      tree,
      environment,
    );
  } catch (error) {
    return { end: { kind: "infrastructureFailed" }, output: String(error), tests: [] };
  }
}

function checkOut(tree: string, ref: string): void {
  resetWorktree(tree);
  git(["-C", tree, "checkout", "--quiet", "--detach", ref]);
}

async function findingFor(tree: string, commit: Commit): Promise<Finding> {
  const { sha } = commit;
  const named = `${sha.slice(0, 7)} "${commit.subject}"`;
  const deleted = pathsIn(
    git([
      "diff-tree",
      "-r",
      "--no-commit-id",
      "--no-renames",
      "--diff-filter=D",
      "-z",
      "--name-only",
      sha,
    ]),
  );
  const plan = planOf(commit, deleted);
  if (plan.kind === "skip") {
    return { kind: "skipped", line: `${named}: skipped, because ${plan.reason}.` };
  }
  checkOut(tree, sha);
  const atCommit = await runIn(tree, plan);
  const decided = commitFindingOf(named, plan, atCommit);
  if (decided !== undefined) return decided;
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
  return parentFindingOf(named, plan, atCommit, await runIn(tree, plan));
}

const [base, head, ...leftOut] = process.argv.slice(2);
if (base === undefined || head === undefined || leftOut.length > 1) {
  console.error(usage);
  process.exit(2);
}
removeTreesOfEndedChecks();
const tree = realpathSync(mkdtempSync(join(tmpdir(), `${treePrefix}${process.pid}-`)));
let problems = 0;
try {
  git(["worktree", "add", "--quiet", "--detach", tree, head]);
  for (const commit of nonMergeFixesBetween(base, head, ...leftOut).reverse()) {
    const { kind, line } = await findingFor(tree, commit);
    if (kind === "flagged") {
      problems += 1;
      console.error(line);
    } else {
      console.log(line);
    }
  }
} finally {
  removeWorktree(process.cwd(), tree);
  rmSync(tree, { recursive: true, force: true });
}
process.exit(problems === 0 ? 0 : 1);
