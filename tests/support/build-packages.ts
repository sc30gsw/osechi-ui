import { execFileSync } from "node:child_process";
import { cachedBuildArguments, inTheCacheKey, removeBuildOutputs } from "#/scripts/cached-build.ts";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { gitVariablesIn } from "#/tests/support/git-free-environment.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";

const packagesBuilt = Symbol.for("osechi.packagesBuilt");
export const packagesBuiltVariable = "OSECHI_PACKAGES_BUILT";
const productionBuild = "production";

export function setup(): void {
  const gitVariables = gitVariablesIn(process.env);
  if (gitVariables.length > 0) {
    throw new Error(
      `tests/support/build-packages.ts: ${gitVariables.join(", ")} reach this setup, and every child it spawns would inherit them. List tests/support/git-free-environment.ts before it in globalSetup.`,
    );
  }
  if (Reflect.get(process, packagesBuilt) === true) return;
  if (process.env[packagesBuiltVariable] === productionBuild) {
    Reflect.set(process, packagesBuilt, true);
    return;
  }
  removeBuildOutputs(repositoryRoot);
  execFileSync(installedVp, cachedBuildArguments, {
    cwd: repositoryRoot,
    env: inTheCacheKey(withoutTestRunnerVariables()),
    stdio: "inherit",
  });
  Reflect.set(process, packagesBuilt, true);
}
