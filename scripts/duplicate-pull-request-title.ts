export type PullRequestTitle = {
  number: number;
  title: string;
  state: "open" | "closed";
  mergedAt: string | null;
  headSha?: string;
};

export const TITLE_SIMILARITY = 3 / 4;

const titleStopWords = new Set([
  "a",
  "an",
  "and",
  "add",
  "bind",
  "by",
  "fix",
  "for",
  "from",
  "give",
  "in",
  "into",
  "its",
  "make",
  "of",
  "on",
  "onto",
  "or",
  "put",
  "the",
  "to",
  "with",
]);

function tokensOfTitle(title: string): Set<string> {
  const withoutPrefix = title.replace(/^[a-z]+(?:\([^)]+\))?!?:\s*/i, "");
  return new Set(
    withoutPrefix
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 1 && !titleStopWords.has(word)),
  );
}

export function titleSimilarityOf(left: string, right: string): number {
  const a = tokensOfTitle(left);
  const b = tokensOfTitle(right);
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const token of a) if (b.has(token)) shared += 1;
  return shared / (a.size + b.size - shared);
}

function named(pulls: readonly PullRequestTitle[]): string {
  return pulls.map((pull) => `#${pull.number}`).join(", ");
}

function colliding(
  others: readonly PullRequestTitle[],
  options: {
    except?: number;
    includeClosedUnmerged: boolean;
  },
): PullRequestTitle[] {
  return others.filter(
    (pull) =>
      pull.mergedAt === null &&
      (options.except === undefined || pull.number !== options.except) &&
      (options.includeClosedUnmerged || pull.state === "open"),
  );
}

export function duplicateTitleProblems(
  title: string,
  others: readonly PullRequestTitle[],
  options: {
    except?: number;
    includeClosedUnmerged: boolean;
    head?: string;
  },
): string[] {
  const candidates = colliding(others, options);
  const exact = candidates.filter((pull) => pull.title === title);
  if (exact.length > 0) {
    const names = named(exact);
    return [
      `Another non-merged pull request has this exact title (${names}). Update or reopen ${names} instead of opening a new pull request with the same title. Fix a mis-typed Conventional commit on that branch (revert it and recommit with the right type), or reopen the closed pull request on that head.`,
    ];
  }
  const sameHead =
    options.head === undefined
      ? []
      : candidates.filter((pull) => pull.headSha !== undefined && pull.headSha === options.head);
  if (sameHead.length > 0) {
    const names = named(sameHead);
    return [
      `Another non-merged pull request has this head (${names}). Update or reopen ${names} instead of opening a new pull request from the same commit.`,
    ];
  }
  const similar = candidates.filter(
    (pull) => titleSimilarityOf(pull.title, title) >= TITLE_SIMILARITY,
  );
  if (similar.length === 0) return [];
  const names = named(similar);
  return [
    `Another non-merged pull request has a near-identical title (${names}). Update or reopen ${names} instead of opening a new pull request with a paraphrased title.`,
  ];
}
