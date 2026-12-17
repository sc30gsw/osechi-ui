import { unmeasuredTimeoutProblems } from "#/scripts/commit-message.ts";
import { git } from "#/scripts/git.ts";

const usage = "usage: check-raised-timeouts.ts <base commit> <head commit> [<default branch>]";

function main([base, head, ...leftOut]: readonly string[]): number {
  if (base === undefined || head === undefined || leftOut.length > 1) {
    console.error(usage);
    return 2;
  }
  const problems = git(["rev-list", "--no-merges", head, "--not", base, ...leftOut])
    .split("\n")
    .filter((sha) => sha !== "")
    .flatMap((sha) =>
      unmeasuredTimeoutProblems({
        sha,
        subject: git(["log", "-1", "--format=%s", sha]).trim(),
        message: git(["log", "-1", "--format=%B", sha]),
        diff: git(["show", "--format=", "-U0", "--no-color", "--no-ext-diff", "--no-renames", sha]),
      }),
    );
  for (const problem of problems) console.error(problem);
  return problems.length === 0 ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
