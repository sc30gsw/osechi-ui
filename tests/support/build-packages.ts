import { execFileSync } from "node:child_process";
import { cachedBuildVariable, installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { gitVariablesIn } from "#/tests/support/git-free-environment.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";

const packagesBuilt = Symbol.for("osechi.packagesBuilt");
export const packagesBuiltVariable = "OSECHI_PACKAGES_BUILT";
const productionBuild = "production";

export function productionEnvironment(): NodeJS.ProcessEnv {
  return { ...withoutTestRunnerVariables(), NODE_ENV: "production" };
}

export function packageBuildArguments(env: NodeJS.ProcessEnv): string[] {
  return ["run", ...(env[cachedBuildVariable] === "1" ? ["--cache"] : []), "-r", "build"];
}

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
  execFileSync(installedVp, packageBuildArguments(process.env), {
    cwd: repositoryRoot,
    env: productionEnvironment(),
    stdio: "inherit",
  });
  Reflect.set(process, packagesBuilt, true);
}
