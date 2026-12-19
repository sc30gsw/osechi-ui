import { unmeasuredTimeoutProblems } from "#/scripts/commit-message.ts";
import { commitsBetween, git, isMerge } from "#/scripts/git.ts";

const usage = "usage: check-raised-timeouts.ts <base commit> <head commit> [<default branch>]";

function main([base, head, ...leftOut]: readonly string[]): number {
  if (base === undefined || head === undefined || leftOut.length > 1) {
    console.error(usage);
    return 2;
  }
  const problems = commitsBetween(base, head, ...leftOut)
    .filter((commit) => !isMerge(commit))
    .flatMap(({ sha, subject }) =>
      unmeasuredTimeoutProblems({
        sha,
        subject,
        message: git(["log", "-1", "--format=%B", sha]),
        diff: git(["show", "--format=", "-U0", "--no-color", "--no-ext-diff", "--no-renames", sha]),
      }),
    );
  for (const problem of problems) console.error(problem);
  return problems.length === 0 ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
