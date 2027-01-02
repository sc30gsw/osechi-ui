import { docsCommitsChangingCode, madeUnderTheDocsRule } from "#/scripts/docs-commits.ts";
import { fixesWithoutATest, withoutRevertedFixes } from "#/scripts/fixes-carry-tests.ts";
import { commitsBetween, isMerge } from "#/scripts/git.ts";

const usage = "usage: check-fixes-carry-tests.ts <base commit> <head commit> [<default branch>]";

const [base, head, ...leftOut] = process.argv.slice(2);
if (base === undefined || head === undefined || leftOut.length > 1) {
  console.error(usage);
  process.exit(2);
}
const commits = commitsBetween(base, head, ...leftOut).filter((commit) => !isMerge(commit));
const problems = [
  ...fixesWithoutATest(withoutRevertedFixes(commits)),
  ...docsCommitsChangingCode(
    commits
      .filter(madeUnderTheDocsRule)
      .map(({ sha, subject }) => ({ sha, subject, compared: [`${sha}^`, sha] })),
  ),
];
for (const problem of problems) console.error(problem);
process.exit(problems.length === 0 ? 0 : 1);
