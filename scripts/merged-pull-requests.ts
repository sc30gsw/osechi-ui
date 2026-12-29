import { field, numberOf, textOf } from "#/scripts/github-api.ts";
import type { Push } from "#/scripts/git.ts";

type Merge = { at: string; commit: string; head: string };

export type PullRequest = {
  number: number;
  base: string;
  merged: Merge | null;
  closed: string | null;
};

export type Answer = { pullRequests: readonly PullRequest[] } | { unanswered: string };

export type Contains = (commit: string, pushed: string) => boolean | undefined;

type Retarget = { number: number; base: string; reopen: boolean };

function closedIn(entry: unknown, number: number): string | null {
  const at = field(entry, "closed_at");
  if (at === null || at === undefined) return null;
  return textOf(at, `the closed_at of #${number}`);
}

const branchRef = "refs/heads/";

function mergeIn(entry: unknown, number: number): Merge | null {
  const at = field(entry, "merged_at");
  if (at === null) return null;
  return {
    at: textOf(at, `the merged_at of #${number}`),
    commit: textOf(field(entry, "merge_commit_sha"), `the merge_commit_sha of merged #${number}`),
    head: textOf(field(field(entry, "head"), "sha"), `the head sha of merged #${number}`),
  };
}

export function pullRequestsIn(answer: unknown): PullRequest[] {
  if (!Array.isArray(answer)) throw new Error("GitHub's answer is not a list of pull requests.");
  return answer.map((entry: unknown) => {
    const number = numberOf(field(entry, "number"), "a pull request's number");
    const base = textOf(field(field(entry, "base"), "ref"), `the base ref of #${number}`);
    return { number, base, merged: mergeIn(entry, number), closed: closedIn(entry, number) };
  });
}

type Merged = { headRepository: string; head: string; base: string; mergedAt: string };

type Repository = { name: string; defaultBranch: string };

export function mayHaveChildren(merged: Merged, repository: Repository): boolean {
  return merged.headRepository === repository.name && merged.head !== repository.defaultBranch;
}

export function retargets(
  targeting: readonly PullRequest[],
  merged: Merged,
  repository: Repository,
): Retarget[] {
  if (!mayHaveChildren(merged, repository)) return [];
  return targeting.flatMap(({ number, base, merged: childMerged, closed }): Retarget[] => {
    if (base !== merged.head || childMerged !== null) return [];
    if (closed === null) return [{ number, base: merged.base, reopen: false }];
    if (closed >= merged.mergedAt) return [{ number, base: merged.base, reopen: true }];
    return [];
  });
}

export function mergedBranchProblems(
  pushes: readonly Push[],
  mergedFrom: (branch: string) => Answer,
  contains: Contains,
): { refusals: string[]; notes: string[] } {
  const refusals: string[] = [];
  const notes: string[] = [];
  for (const { localSha, remoteRef } of pushes) {
    if (!remoteRef.startsWith(branchRef)) continue;
    const branch = remoteRef.slice(branchRef.length);
    const answer = mergedFrom(branch);
    if ("unanswered" in answer) {
      notes.push(
        `Note: this push goes ahead unchecked, since GitHub did not say whether a pull request from ${branch} merged: ${answer.unanswered}`,
      );
      continue;
    }
    for (const { number, base, merged } of answer.pullRequests) {
      if (merged === null || contains(merged.head, localSha) !== true) continue;
      const mergeCommit = merged.commit.slice(0, 7);
      const held = contains(merged.commit, localSha);
      if (held === undefined) {
        notes.push(
          `Note: this push goes ahead unchecked, since #${number} from ${branch} merged into ${base} as ${mergeCommit}, a commit this shallow checkout lacks, so it cannot tell whether the push holds that merge. Run git fetch --unshallow to have it checked.`,
        );
      } else if (!held) {
        refusals.push(
          `Refused: ${branch} is the head of #${number}, which merged into ${base} at ${merged.at} as ${mergeCommit}, and the pushed commit ${localSha.slice(0, 7)} does not hold that merge. Fetch ${base}, then start ${branch} again from ${base}, or merge ${base} into it, and open a new pull request.`,
        );
      }
    }
  }
  return { refusals, notes };
}
