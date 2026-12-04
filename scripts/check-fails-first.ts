import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  findingOf,
  otherEngines,
  trialOf,
  type FixCommit,
  type RunTrial,
  type TrialRun,
} from "#/scripts/fails-first.ts";
import { isFix } from "#/scripts/fixes-carry-tests.ts";
import { commitsBetween, git } from "#/scripts/git.ts";
import { cleanEnvironment, installIfNeeded, runCommand } from "#/scripts/run-skill-checks.ts";
import { parseVitestJsonReport } from "#/scripts/skill-checks.ts";

const usage = "usage: check-fails-first.ts <base commit> <head commit>";
const trialTimeoutMs = 600_000;

function fixCommitsBetween(base: string, head: string): FixCommit[] {
  return commitsBetween(base, head)
    .filter(({ subject, parents }) => parents.length < 2 && isFix(subject))
    .reverse()
    .map(({ sha, subject, files }) => {
      const present = new Set(
        git(["ls-tree", "-r", "-z", "--name-only", sha, "--", ...files]).split("\0"),
      );
      return {
        sha,
        subject,
        kept: files.filter((file) => present.has(file)),
        deleted: files.filter((file) => !present.has(file)),
      };
    });
}

async function runOnParent(sha: string, trial: RunTrial): Promise<TrialRun> {
  const tree = realpathSync(mkdtempSync(join(tmpdir(), "solix-fails-first-")));
  const report = join(tree, "fails-first-report.json");
  git(["worktree", "add", "--quiet", "--detach", tree, `${sha}^`]);
  try {
    if (trial.written.length > 0) git(["-C", tree, "checkout", sha, "--", ...trial.written]);
    if (trial.deleted.length > 0) git(["-C", tree, "rm", "--quiet", "--", ...trial.deleted]);
    installIfNeeded(tree);
    const { timedOut } = await runCommand(
      join(tree, "node_modules/.bin/vp"),
      [
        "test",
        "run",
        "--reporter=json",
        `--outputFile=${report}`,
        ...otherEngines.flatMap((engine) => ["--project", engine]),
        ...trial.tests,
      ],
      tree,
      cleanEnvironment(),
      trialTimeoutMs,
    );
    const tests =
      !timedOut && existsSync(report)
        ? parseVitestJsonReport(readFileSync(report, "utf8"), tree)
        : undefined;
    return { timedOut, tests };
  } finally {
    git(["worktree", "remove", "--force", tree]);
    rmSync(tree, { recursive: true, force: true });
  }
}

const [base, head, ...extra] = process.argv.slice(2);
if (base === undefined || head === undefined || extra.length > 0) {
  console.error(usage);
  process.exit(2);
}
let problems = 0;
for (const commit of fixCommitsBetween(base, head)) {
  const named = `${commit.sha.slice(0, 7)} "${commit.subject}"`;
  const trial = trialOf(commit);
  if (trial.kind === "skip") {
    console.log(`${named}: skipped, because ${trial.reason}.`);
    continue;
  }
  const { ok, line } = findingOf(named, trial, await runOnParent(commit.sha, trial));
  if (ok) {
    console.log(line);
  } else {
    problems += 1;
    console.error(line);
  }
}
process.exit(problems === 0 ? 0 : 1);
