export type PullRequestTitle = {
  number: number;
  title: string;
  state: "open" | "closed";
  mergedAt: string | null;
};

export function duplicateTitleProblems(
  title: string,
  others: readonly PullRequestTitle[],
  options: {
    except?: number;
    /** Before create: true, so a closed unmerged twin must be reopened. On an open PR: false, so only another open twin fails. */
    includeClosedUnmerged: boolean;
  },
): string[] {
  const duplicates = others.filter(
    (pull) =>
      pull.mergedAt === null &&
      pull.title === title &&
      (options.except === undefined || pull.number !== options.except) &&
      (options.includeClosedUnmerged || pull.state === "open"),
  );
  if (duplicates.length === 0) return [];
  const named = duplicates.map((pull) => `#${pull.number}`).join(", ");
  return [
    `Another non-merged pull request has this exact title (${named}). Update or reopen ${named} instead of opening a new pull request with the same title. Fix a mis-typed Conventional commit on that branch (revert it and recommit with the right type), or reopen the closed pull request on that head.`,
  ];
}
