import { fixesWithoutATest, nonMergeFixesBetween } from "#/scripts/fixes-carry-tests.ts";

const usage = "usage: check-fixes-carry-tests.ts <base commit> <head commit> [<default branch>]";

const [base, head, ...leftOut] = process.argv.slice(2);
if (base === undefined || head === undefined || leftOut.length > 1) {
  console.error(usage);
  process.exit(2);
}
const problems = fixesWithoutATest(nonMergeFixesBetween(base, head, ...leftOut));
for (const problem of problems) console.error(problem);
process.exit(problems.length === 0 ? 0 : 1);
