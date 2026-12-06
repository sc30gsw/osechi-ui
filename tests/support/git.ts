import { type GitRun, gitFailure, gitRun } from "#/scripts/git.ts";

const scratchSettings = [
  "-c",
  "user.name=Test",
  "-c",
  "user.email=test@example.com",
  "-c",
  "core.hooksPath=/dev/null",
  "-c",
  "commit.gpgsign=false",
];
const withoutTheUsersConfig = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };

export function runInScratchRepository(
  root: string,
  args: readonly string[],
  extraEnv: NodeJS.ProcessEnv = {},
): GitRun {
  return gitRun([...scratchSettings, ...args], {
    cwd: root,
    env: { ...process.env, ...withoutTheUsersConfig, ...extraEnv },
  });
}

export function gitInScratchRepository(
  root: string,
  args: readonly string[],
  expectedStatus = 0,
  extraEnv: NodeJS.ProcessEnv = {},
): string {
  const run = runInScratchRepository(root, args, extraEnv);
  if (run.status !== expectedStatus) throw gitFailure(args, run, { cwd: root, expectedStatus });
  return run.stdout;
}
