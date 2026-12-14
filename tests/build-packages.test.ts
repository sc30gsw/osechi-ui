import { expect, test } from "vite-plus/test";
import { cachedBuildVariable } from "#/scripts/repository.ts";
import { cleanEnvironment } from "#/scripts/worktree-run.ts";
import { packageBuildArguments } from "#/tests/support/build-packages.ts";

test(
  "the package build uses the task cache only where the skill-check runner says so, because a restore keeps a file that an earlier build left in dist",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(packageBuildArguments({})).toEqual(["run", "-r", "build"]);
    expect(packageBuildArguments({ [cachedBuildVariable]: "0" })).toEqual(["run", "-r", "build"]);
    expect(packageBuildArguments(cleanEnvironment())).toEqual(["run", "--cache", "-r", "build"]);
  },
);
