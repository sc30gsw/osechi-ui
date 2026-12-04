import { matchesGlob } from "node:path";
import { isVerificationFile, testFiles, type Commit } from "#/scripts/fixes-carry-tests.ts";
import type { Observed, ObservedTest } from "#/scripts/skill-checks.ts";

type Plan =
  | { readonly kind: "skip"; readonly reason: string }
  | {
      readonly kind: "run";
      readonly tests: readonly string[];
      readonly verification: readonly string[];
    };

export type RunPlan = Extract<Plan, { kind: "run" }>;

export type Finding = { readonly kind: "held" | "skipped" | "flagged"; readonly line: string };

const storySpec = "apps/storybook/tests/story-spec.test.ts";
const outputLinesShown = 20;

export function planOf({ files }: Commit): Plan {
  if (files.every(isVerificationFile)) {
    return {
      kind: "skip",
      reason: "it changes only verification files, so its parent has the same sources",
    };
  }
  const verification = files.filter(isVerificationFile);
  const tests = verification.filter((path) => matchesGlob(path, testFiles) && path !== storySpec);
  if (tests.length === 0) {
    return {
      kind: "skip",
      reason: `it adds or changes no test file that Vitest runs alone (${storySpec} runs only after the stories projects)`,
    };
  }
  return { kind: "run", tests, verification };
}

function tailOf(output: string): string {
  return output
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .slice(-outputLinesShown)
    .map((line) => `  ${line}`)
    .join("\n");
}

function testsIn({ tests }: RunPlan): string {
  return `tests (${tests.join(", ")})`;
}

function ranIn({ tests }: RunPlan, observed: Observed): ObservedTest[] {
  return observed.tests.filter(({ file }) => tests.includes(file));
}

function unjudgeable(
  named: string,
  plan: RunPlan,
  where: string,
  observed: Observed,
): Finding | undefined {
  const files = testsIn(plan);
  if (observed.timedOut || observed.exit === null) {
    return { kind: "flagged", line: `${named}: its ${files} timed out ${where}.` };
  }
  if (observed.infrastructureFailure || ranIn(plan, observed).length === 0) {
    const what = observed.infrastructureFailure
      ? `could not install the dependencies of its ${files} ${where}`
      : `the run of its ${files} errored before any test ran ${where}`;
    return {
      kind: "flagged",
      line: `${named}: ${what}, so nothing shows the tests fail without the fix. The end of its output:\n${tailOf(observed.output)}`,
    };
  }
  return undefined;
}

export function commitFindingOf(
  named: string,
  plan: RunPlan,
  atCommit: Observed,
): Finding | undefined {
  if (
    !atCommit.infrastructureFailure &&
    atCommit.exit === 0 &&
    ranIn(plan, atCommit).length === 0
  ) {
    return {
      kind: "skipped",
      line: `${named}: skipped, because Vitest runs none of its ${testsIn(plan)}.`,
    };
  }
  const unjudged = unjudgeable(named, plan, "at the commit", atCommit);
  if (unjudged !== undefined) return unjudged;
  if (atCommit.exit !== 0) {
    return {
      kind: "flagged",
      line: `${named}: the run of its ${testsIn(plan)} exited ${atCommit.exit} at the commit, so not every test of them passes with the fix. The end of its output:\n${tailOf(atCommit.output)}`,
    };
  }
  if (!ranIn(plan, atCommit).some(({ state }) => state === "passed")) {
    return {
      kind: "flagged",
      line: `${named}: none of its ${testsIn(plan)} passes at the commit.`,
    };
  }
  return undefined;
}

export function parentFindingOf(
  named: string,
  plan: RunPlan,
  atCommit: Observed,
  onParent: Observed,
): Finding {
  const unjudged = unjudgeable(named, plan, "on its parent", onParent);
  if (unjudged !== undefined) return unjudged;
  const passing = ranIn(plan, atCommit).filter(({ state }) => state === "passed");
  const proof = ranIn(plan, onParent).find(
    (test) =>
      test.state === "failed" &&
      test.collectionError !== true &&
      passing.some((passed) => passed.file === test.file && passed.name === test.name),
  );
  if (proof !== undefined) {
    return {
      kind: "held",
      line: `${named}: ${proof.file} > ${proof.name} passes at the commit and fails on its parent.`,
    };
  }
  return {
    kind: "flagged",
    line: `${named} is a fix with no test that passes at the commit and fails on its parent with only the commit's verification files applied: each of its ${testsIn(plan)} that passes at the commit passes on its parent too, or its file cannot load there, which never counts. Add a test that fails without the fix's change to its sources.`,
  };
}
