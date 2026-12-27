import { type Commit, commitsBetween, gitRun, pathsIn } from "#/scripts/git.ts";
import { mainRef } from "#/scripts/pull-request-check/base.ts";

export type OwnChanges = { files: readonly string[]; commits: readonly Commit[] };

export function ownChangesBetween(base: string, head: string): OwnChanges | undefined {
  const diff = gitRun(["diff", "--name-only", "--no-renames", "-z", `${base}...${head}`]);
  return diff.status === 0
    ? { files: pathsIn(diff.stdout), commits: commitsBetween(base, head, mainRef) }
    : undefined;
}
