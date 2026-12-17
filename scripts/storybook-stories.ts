import { gitFailure, gitRun, pathsIn } from "#/scripts/git.ts";

export const storyGlob = "apps/storybook/src/**/*.stories.tsx";

export function trackedStories(root: string): string[] {
  const args = ["ls-files", "-z", "--", `:(glob)${storyGlob}`];
  const run = gitRun(args, { cwd: root });
  if (run.status !== 0) throw gitFailure(args, run, { cwd: root });
  return pathsIn(run.stdout).sort();
}
