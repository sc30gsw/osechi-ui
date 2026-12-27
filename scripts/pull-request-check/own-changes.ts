import { type Commit, commitsBetween, gitRun, pathsIn } from "#/scripts/git.ts";
import { mainRef } from "#/scripts/pull-request-check/base.ts";

export type OwnChanges = { files: readonly string[]; commits: readonly Commit[] };

export function ownChangesBetween(base: string, head: string): OwnChanges | undefined {
  const diff = gitRun(["diff", "--name-only", "--no-renames", "-z", `${base}...${head}`]);
  if (diff.status !== 0) return undefined;
  const commits = commitsBetween(base, head, mainRef);
  const changed = new Set(commits.flatMap(({ files }) => files));
  return { files: pathsIn(diff.stdout).filter((file) => changed.has(file)), commits };
}
