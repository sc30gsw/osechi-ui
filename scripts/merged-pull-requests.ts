import { field } from "#/scripts/github-api.ts";
import type { Push } from "#/scripts/git.ts";

type Merge = { at: string; commit: string; head: string };

export type PullRequest = { number: number; base: string; merged: Merge | null };

export type Answer = { pullRequests: readonly PullRequest[] } | { unanswered: string };

export type Contains = (commit: string, pushed: string) => boolean | undefined;

type Retarget = { number: number; base: string };

const branchRef = "refs/heads/";

function mergeIn(entry: unknown): Merge | null {
  const at = field(entry, "merged_at");
  const commit = field(entry, "merge_commit_sha");
  const head = field(field(entry, "head"), "sha");
  if (at === null) return null;
  if (typeof at !== "string" || typeof commit !== "string" || typeof head !== "string") {
    throw new Error("GitHub's answer holds a merged pull request with no merge commit or head.");
  }
  return { at, commit, head };
}

export function pullRequestsIn(answer: unknown): PullRequest[] {
  if (!Array.isArray(answer)) throw new Error("GitHub's answer is not a list of pull requests.");
  return answer.map((entry: unknown) => {
    const number = field(entry, "number");
    const base = field(field(entry, "base"), "ref");
    if (typeof number !== "number" || typeof base !== "string") {
      throw new Error("GitHub's answer holds an entry that is not a pull request.");
    }
    return { number, base, merged: mergeIn(entry) };
  });
}

type Merged = { headRepository: string; head: string; base: string };

type Repository = { name: string; defaultBranch: string };

export function mayHaveChildren(merged: Merged, repository: Repository): boolean {
  return merged.headRepository === repository.name && merged.head !== repository.defaultBranch;
}

export function retargets(
  open: readonly PullRequest[],
  merged: Merged,
  repository: Repository,
): Retarget[] {
  if (!mayHaveChildren(merged, repository)) return [];
  return open
    .filter(({ base }) => base === merged.head)
    .map(({ number }) => ({ number, base: merged.base }));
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
          `Note: this push goes ahead unchecked, since #${number} from ${branch} merged into ${base} as ${mergeCommit}, a commit this checkout lacks, so it cannot tell whether the push holds that merge. Fetch ${base} to have it checked.`,
        );
      } else if (!held) {
        refusals.push(
          `Refused: ${branch} is the head of #${number}, which merged into ${base} at ${merged.at} as ${mergeCommit}, and the pushed commit ${localSha.slice(0, 7)} does not hold that merge, so it builds on ${branch} as it stood before the merge and never reaches ${base}. Start ${branch} again from ${base}, or merge ${base} into it, and open a new pull request.`,
        );
      }
    }
  }
  return { refusals, notes };
}
