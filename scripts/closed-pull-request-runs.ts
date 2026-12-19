import { field } from "#/scripts/github-api.ts";

export const activeStatuses = ["queued", "in_progress", "waiting", "pending", "requested"] as const;

export const keptWorkflows = [".github/workflows/evidence-video-pr.yml"];

export type BranchRun = {
  id: number;
  branch: string;
  repository: string;
  path: string;
  createdAt: string;
};

type Closed = { headRepository: string; head: string; closedAt: string };

type Repository = { name: string; defaultBranch: string };

export function runsIn(pages: unknown): BranchRun[] {
  if (!Array.isArray(pages)) throw new Error("GitHub's answer is not a list of pages of runs.");
  return pages.flatMap((page: unknown) => {
    const runs = field(page, "workflow_runs");
    if (!Array.isArray(runs)) throw new Error("GitHub's answer holds a page with no list of runs.");
    return runs.map((entry: unknown) => {
      const id = field(entry, "id");
      const branch = field(entry, "head_branch");
      const repository = field(field(entry, "head_repository"), "full_name");
      const path = field(entry, "path");
      const createdAt = field(entry, "created_at");
      if (
        typeof id !== "number" ||
        typeof branch !== "string" ||
        typeof repository !== "string" ||
        typeof path !== "string" ||
        typeof createdAt !== "string"
      ) {
        throw new Error("GitHub's answer holds an entry that is not a workflow run.");
      }
      return { id, branch, repository, path, createdAt };
    });
  });
}

export function isOwnBranch(closed: Closed, repository: Repository): boolean {
  return closed.headRepository === repository.name && closed.head !== repository.defaultBranch;
}

export function runsToCancel(
  runs: readonly BranchRun[],
  closed: Closed,
  repository: Repository,
  ownRun: number,
): number[] {
  if (!isOwnBranch(closed, repository)) return [];
  const closedAt = Date.parse(closed.closedAt);
  const ids = runs
    .filter(
      ({ id, branch, repository: from, path, createdAt }) =>
        id !== ownRun &&
        branch === closed.head &&
        from === repository.name &&
        !keptWorkflows.some((kept) => path.startsWith(kept)) &&
        Date.parse(createdAt) < closedAt,
    )
    .map(({ id }) => id);
  return [...new Set(ids)];
}
