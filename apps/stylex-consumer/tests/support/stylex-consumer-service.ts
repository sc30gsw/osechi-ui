import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { defineService } from "e2e";
import { installedVp } from "../../../../scripts/repository.ts";
import { withoutTestRunnerVariables } from "../../../../tests/support/test-runner-environment.ts";

const buildTimeout = 300_000;
const appDirectory = join(import.meta.dirname, "../..");

export const stylexConsumerBuild = defineService({
  startupTimeout: buildTimeout + 30_000,
  async *start() {
    const build = spawnSync(installedVp, ["run", "build"], {
      cwd: appDirectory,
      env: withoutTestRunnerVariables(),
      encoding: "utf8",
      timeout: buildTimeout,
    });
    const output = stripVTControlCharacters(`${build.stdout}${build.stderr}`);
    if (build.status !== 0) {
      throw new Error(`the StyleX consumer build failed\n${output}${build.error ?? ""}`);
    }

    yield {};
  },
});
