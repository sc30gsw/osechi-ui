import { spawnSync } from "node:child_process";
import { gitFailure, gitRun, pathsIn } from "#/scripts/git.ts";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";

const testOrStory = /\.(?:test|stories)\.tsx?$/;
const fixture = /(?:^|\/)fixtures\//;
const rulesFolder = "tests/rules/";

export function testsToRun(changed: readonly string[]): string[] {
  return [
    rulesFolder,
    ...changed.filter(
      (path) => testOrStory.test(path) && !fixture.test(path) && !path.startsWith(rulesFolder),
    ),
  ];
}

function changedAndStillThere(base: string): string[] {
  const args = ["diff", "--name-only", "--no-renames", "--diff-filter=d", "-z", "--merge-base"];
  const run = gitRun([...args, base, "HEAD"], { cwd: repositoryRoot });
  if (run.status !== 0) throw gitFailure(args, run);
  return pathsIn(run.stdout);
}

if (import.meta.main) {
  const base = process.argv[2];
  if (base === undefined) {
    console.error("usage: run-changed-tests.ts <base>");
    process.exit(2);
  }
  const files = testsToRun(changedAndStillThere(base));
  console.log(`Tests to run:\n${files.join("\n")}`);
  const run = spawnSync(installedVp, ["test", "run", ...files], {
    cwd: repositoryRoot,
    stdio: "inherit",
  });
  process.exitCode = run.status ?? 1;
}
