import { extname } from "node:path";
import { git, pathsIn } from "#/scripts/git.ts";
import { childrenConditionProblems, mergeObjectLiteralProblems } from "#/scripts/solid-sources.ts";
import { parseAll, virtualFile } from "#/scripts/syntax.ts";

const usage = "usage: check-solid-sources.ts <commit>";
const sourceFolder = "packages/core/src";
const sourceFile = /\.tsx?$/;

function main([commit, ...extra]: readonly string[]): number {
  if (commit === undefined || extra.length > 0) {
    console.error(usage);
    return 2;
  }
  const files = pathsIn(
    git(["ls-tree", "-r", "-z", "--name-only", commit, "--", sourceFolder]),
  ).filter((file) => sourceFile.test(file));
  const parsed = parseAll(
    files.map((file) => virtualFile(git(["show", `${commit}:${file}`]), extname(file))),
  );
  const sources = files.map((file, index) => ({ file, source: parsed[index] }));
  const problems = [...childrenConditionProblems(sources), ...mergeObjectLiteralProblems(sources)];
  for (const problem of problems) console.error(problem);
  return problems.length === 0 ? 0 : 1;
}

process.exitCode = main(process.argv.slice(2));
