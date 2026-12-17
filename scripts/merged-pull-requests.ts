import { field } from "#/scripts/github-api.ts";
import type { Push } from "#/scripts/git.ts";

export type PullRequest = { number: number; base: string; mergedAt: string | null };

export type Answer = { pullRequests: readonly PullRequest[] } | { unanswered: string };

type Retarget = { number: number; base: string };

const branchRef = "refs/heads/";

export function pullRequestsIn(answer: unknown): PullRequest[] {
  if (!Array.isArray(answer)) throw new Error("GitHub's answer is not a list of pull requests.");
  return answer.map((entry: unknown) => {
    const number = field(entry, "number");
    const base = field(field(entry, "base"), "ref");
    const mergedAt = field(entry, "merged_at");
    if (
      typeof number !== "number" ||
      typeof base !== "string" ||
      (mergedAt !== null && typeof mergedAt !== "string")
    ) {
      throw new Error("GitHub's answer holds an entry that is not a pull request.");
    }
    return { number, base, mergedAt };
  });
}

export function retargets(
  open: readonly PullRequest[],
  merged: { head: string; base: string },
): Retarget[] {
  return open
    .filter(({ base }) => base === merged.head && merged.head !== merged.base)
    .map(({ number }) => ({ number, base: merged.base }));
}

export function mergedBranchProblems(
  pushes: readonly Push[],
  mergedFrom: (branch: string) => Answer,
): { refusals: string[]; notes: string[] } {
  const branches = [
    ...new Set(
      pushes
        .filter(({ remoteRef }) => remoteRef.startsWith(branchRef))
        .map(({ remoteRef }) => remoteRef.slice(branchRef.length)),
    ),
  ];
  const refusals: string[] = [];
  const notes: string[] = [];
  for (const branch of branches) {
    const answer = mergedFrom(branch);
    if ("unanswered" in answer) {
      notes.push(
        `Note: this push goes ahead unchecked, since GitHub did not say whether a pull request from ${branch} merged: ${answer.unanswered}`,
      );
      continue;
    }
    for (const { number, base, mergedAt } of answer.pullRequests) {
      if (mergedAt === null) continue;
      refusals.push(
        `Refused: ${branch} is the head of #${number}, which merged into ${base} at ${mergedAt}, so a commit pushed to ${branch} now never reaches ${base}. Branch from ${base}, push the commits there, and open a new pull request.`,
      );
    }
  }
  return { refusals, notes };
}
