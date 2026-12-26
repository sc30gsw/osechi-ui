import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { git, gitRun } from "#/scripts/git.ts";
import { type ReviewName, reviewLines } from "#/scripts/pull-request-text.ts";

export const reviewNames = Object.keys(reviewLines) as ReviewName[];

const recordCommand = "node scripts/record-review.ts";

function placeOf(cwd: string, commit: string, review: ReviewName): string {
  const shared = git(["rev-parse", "--git-common-dir"], { cwd }).trim();
  return join(resolve(cwd, shared), "reviews", commit, `${review}.md`);
}

export function reviewCheckoutRefusals(cwd: string): string[] {
  const onABranch = gitRun(["symbolic-ref", "--quiet", "HEAD"], { cwd }).status === 0;
  const changed = git(["status", "--porcelain"], { cwd }).trim() !== "";
  return [
    ...(onABranch
      ? [
          "This checkout is on a branch, whose newest commit can be one the reviewer never read. Run this in the checkout that scripts/review-checkout.ts made for the review.",
        ]
      : []),
    ...(changed
      ? ["This checkout holds changes that are in no commit, so no commit says what was reviewed."]
      : []),
  ];
}

export function recordReview(cwd: string, review: ReviewName, counts: string): string {
  const commit = git(["rev-parse", "HEAD"], { cwd }).trim();
  const line = `${reviewLines[review]}${commit.slice(0, 9)}${counts}`;
  const place = placeOf(cwd, commit, review);
  mkdirSync(dirname(place), { recursive: true });
  writeFileSync(place, line);
  return line;
}

export function recordedReviewLines(cwd: string): string[] {
  const own = ["rev-list", "--first-parent", "HEAD", "^refs/remotes/origin/main"];
  const commits = gitRun(own, { cwd }).stdout.split("\n").filter(Boolean);
  return reviewNames.flatMap((review) => {
    const place = commits
      .map((commit) => placeOf(cwd, commit, review))
      .find((each) => existsSync(each));
    return place === undefined ? [] : [readFileSync(place, "utf8")];
  });
}

export function handWrittenReviewProblems(file: string, prose: readonly string[]): string[] {
  return reviewNames
    .filter((review) => prose.some((line) => line.trimStart().startsWith(`- ${review}:`)))
    .map(
      (review) =>
        `${file} holds a ${review} line. Take it out: the command writes it from the record that ${recordCommand} makes in the checkout of the review, so it names the commit that was read.`,
    );
}
