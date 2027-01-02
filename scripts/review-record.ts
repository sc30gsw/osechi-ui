import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { git, gitRun, sharedGitFolder } from "#/scripts/git.ts";
import { mainRef } from "#/scripts/pull-request-check/base.ts";
import { type RecordedReview, type ReviewName, reviewLines } from "#/scripts/pull-request-text.ts";

type JudgedFindings = {
  readonly fixed: number;
  readonly followUp: number;
  readonly dismissed: number;
};
export type PassedReview =
  | { readonly review: "comment-sicko" }
  | { readonly review: "Thermos"; readonly findings: JudgedFindings };

const reviewNames = Object.keys(reviewLines) as ReviewName[];

function placeOf(shared: string, commit: string, review: ReviewName): string {
  return join(shared, "reviews", commit, `${review}.md`);
}

function rulesPassedPlace(cwd: string): string {
  const commit = git(["rev-parse", "HEAD"], { cwd }).trim();
  return join(sharedGitFolder(cwd), "reviews", commit, "rules-passed");
}

export function keepRulesPassed(cwd: string): void {
  const place = rulesPassedPlace(cwd);
  mkdirSync(dirname(place), { recursive: true });
  writeFileSync(place, "");
}

export function rulesHavePassed(cwd: string): boolean {
  return existsSync(rulesPassedPlace(cwd));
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
    ...(rulesHavePassed(cwd)
      ? []
      : [
          "The rules tests have not passed on this commit, and a fix for one of them would need another review. Run node scripts/review-checkout.ts <head> with this commit: it runs them. Then record this review again.",
        ]),
  ];
}

function countsOf({ fixed, followUp, dismissed }: JudgedFindings): string {
  return ` (fixed ${fixed}, follow-up ${followUp}, dismissed ${dismissed})`;
}

export function recordReview(cwd: string, passed: PassedReview): string {
  const commit = git(["rev-parse", "HEAD"], { cwd }).trim();
  const counts = passed.review === "Thermos" ? countsOf(passed.findings) : "";
  const line = `${reviewLines[passed.review]}${commit.slice(0, 9)}${counts}`;
  const place = placeOf(sharedGitFolder(cwd), commit, passed.review);
  mkdirSync(dirname(place), { recursive: true });
  writeFileSync(place, line);
  return line;
}

export function recordedReviews(cwd: string): RecordedReview[] {
  const shared = sharedGitFolder(cwd);
  const own = git(["rev-list", "--first-parent", "HEAD", `^${mainRef}`], { cwd });
  const commits = own.split("\n").filter(Boolean);
  return reviewNames.flatMap((review) => {
    const commit = commits.find((each) => existsSync(placeOf(shared, each, review)));
    return commit === undefined
      ? []
      : [{ review, commit, line: readFileSync(placeOf(shared, commit, review), "utf8") }];
  });
}

export function recordedReviewLines(cwd: string): string[] {
  return recordedReviews(cwd).map(({ line }) => line);
}

export function handWrittenReviewProblems(file: string, prose: readonly string[]): string[] {
  return reviewNames
    .filter((review) => prose.some((line) => line.trimStart().startsWith(`- ${review}:`)))
    .map(
      (review) =>
        `${file} holds a ${review} line. Take it out: the command writes it from the record that node scripts/record-review.ts makes in the checkout of the review, so it names the commit that was read. When a review passed and this clone has no record of it, make a checkout of the commit it read with scripts/review-checkout.ts and record it there.`,
    );
}
