import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  commitFindingOf,
  holdsAFailedTest,
  holdsATestOutOfReach,
  parentFindingOf,
  planOf,
  specPlanOf,
  specsReading,
  testNamePatternOf,
  withSpecFinding,
  withoutInheritedReds,
  type Finding,
  type RunPlan,
} from "#/scripts/fails-first.ts";
import { nonMergeFixesBetween } from "#/scripts/fixes-carry-tests.ts";
import { type Commit, git, pathsIn, sharedGitFolder } from "#/scripts/git.ts";
import type { Observed } from "#/scripts/skill-checks.ts";
import {
  cleanEnvironment,
  defaultExecute,
  drawFirstFrameIn,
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

type Reach = "every engine" | "the first failure in Chromium";

async function runIn(tree: string, plan: RunPlan, reach: Reach): Promise<Observed> {
  const testNamePattern = testNamePatternOf(plan);
  try {
    installIfNeeded(tree);
    installBrowsersIn(tree);
    drawFirstFrameIn(tree);
    const env = withTheTreesOwnBin(cleanEnvironment(), tree);
    const searching = reach === "the first failure in Chromium";
    return defaultExecute(
      {
        tool: "vitest",
        files: plan.tests,
        passWithNoTests: true,
        ...(testNamePattern === undefined ? {} : { testNamePattern }),
        ...(searching ? { stopsAtTheFirstFailure: true } : {}),
      },
      tree,
      searching ? { ...env, OSECHI_ENGINES: "chromium" } : env,
    );
  } catch (error) {
    return { end: { kind: "infrastructureFailed" }, output: String(error), tests: [] };
  }
}

function checkOut(tree: string, ref: string): void {
  resetWorktree(tree);
  git(["-C", tree, "checkout", "--quiet", "--detach", ref]);
}

type Judged = { readonly finding: Finding; readonly settled: boolean };

async function runAtCommit(tree: string, sha: string, plan: RunPlan): Promise<Observed> {
  checkOut(tree, sha);
  const atCommit = await runIn(tree, plan, "every engine");
  if (!holdsAFailedTest(atCommit)) return atCommit;
  checkOut(tree, `${sha}^`);
  return withoutInheritedReds(atCommit, await runIn(tree, plan, "every engine"));
}

async function judge(tree: string, sha: string, named: string, plan: RunPlan): Promise<Judged> {
  const atCommit = await runAtCommit(tree, sha, plan);
  const decided = commitFindingOf(named, plan, atCommit);
  if (decided !== undefined) return { finding: decided, settled: decided.kind !== "skipped" };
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
  const findingWithin = async (reach: Reach) =>
    parentFindingOf(named, plan, atCommit, await runIn(tree, plan, reach));
  const quick = await findingWithin("the first failure in Chromium");
  const finding = quick.kind === "held" ? quick : await findingWithin("every engine");
  return { finding, settled: finding.kind === "held" };
}

function pathsOf(sha: string, filter: "A" | "D" | "M"): string[] {
  return pathsIn(
    git([
      "diff-tree",
      "-r",
      "--no-commit-id",
      "--no-renames",
      `--diff-filter=${filter}`,
      "-z",
      "--name-only",
      sha,
    ]),
  );
}

async function findingFor(tree: string, commit: Commit): Promise<Finding> {
  const { sha } = commit;
  const named = `${sha.slice(0, 7)} "${commit.subject}"`;
  const deleted = pathsOf(sha, "D");
  const plan = planOf(commit, deleted);
  const { finding, settled }: Judged =
    plan.kind === "skip"
      ? {
          finding: { kind: "skipped", line: `${named}: skipped, because ${plan.reason}.` },
          settled: false,
        }
      : await judge(tree, sha, named, plan);
  if (settled || (plan.kind === "skip" && holdsATestOutOfReach(commit, deleted))) return finding;
  checkOut(tree, sha);
  const readers = specsReading(tree, { modified: pathsOf(sha, "M"), added: pathsOf(sha, "A") });
  const specPlan = specPlanOf(commit, readers);
  if (specPlan === undefined) return finding;
  return withSpecFinding(finding, (await judge(tree, sha, named, specPlan)).finding);
}

const [base, head, ...leftOut] = process.argv.slice(2);
if (base === undefined || head === undefined || leftOut.length > 1) {
  console.error(usage);
  process.exit(2);
}
removeTreesOfEndedChecks();
const proofs = join(sharedGitFolder(process.cwd()), "fix-proofs");
const tree = realpathSync(mkdtempSync(join(tmpdir(), `${treePrefix}${process.pid}-`)));
let problems = 0;
try {
  git(["worktree", "add", "--quiet", "--detach", tree, head]);
  for (const commit of nonMergeFixesBetween(base, head, ...leftOut).reverse()) {
    const proof = join(proofs, commit.sha);
    if (existsSync(proof)) {
      console.log(`${commit.sha.slice(0, 7)} "${commit.subject}": proved here before.`);
      continue;
    }
    const { kind, line } = await findingFor(tree, commit);
    if (kind === "held") {
      mkdirSync(proofs, { recursive: true });
      writeFileSync(proof, line);
    }
    if (kind === "flagged" || kind === "unjudged") {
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
