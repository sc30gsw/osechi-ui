import { matchesGlob } from "node:path";
import { isVerificationFile, testFiles } from "#/scripts/fixes-carry-tests.ts";
import type { Commit } from "#/scripts/git.ts";
import {
  describeEnd,
  testNameOf,
  withOutputTail,
  type Observed,
  type ObservedTest,
} from "#/scripts/skill-checks.ts";

type Plan =
  | { readonly kind: "skip"; readonly reason: string }
  | {
      readonly kind: "run";
      readonly tests: readonly string[];
      readonly verification: readonly string[];
    };

export type RunPlan = Extract<Plan, { kind: "run" }>;

export type Finding = {
  readonly kind: "held" | "skipped" | "flagged" | "unjudged";
  readonly line: string;
};

export const storySpec = "apps/storybook/tests/story-spec.test.ts";
const stories = "apps/storybook/src/**/*.stories.tsx";

function whyNotRun(path: string, deleted: readonly string[]): string | undefined {
  if (deleted.includes(path)) return `it deletes ${path}`;
  if (path === storySpec) return `${path} runs only after the stories projects`;
  if (matchesGlob(path, stories)) return `${path} runs only in the stories projects`;
  return undefined;
}

export function planOf({ files }: Commit, deleted: readonly string[]): Plan {
  if (files.every(isVerificationFile)) {
    return {
      kind: "skip",
      reason: "it changes only verification files, so its parent has the same sources",
    };
  }
  const verification = files.filter(isVerificationFile);
  const judged = verification
    .filter((path) => matchesGlob(path, testFiles) || matchesGlob(path, stories))
    .map((path) => ({ path, why: whyNotRun(path, deleted) }));
  const tests = judged.flatMap(({ path, why }) => (why === undefined ? [path] : []));
  const reasons = judged.flatMap(({ why }) => (why === undefined ? [] : [why]));
  if (tests.length === 0) {
    return {
      kind: "skip",
      reason:
        reasons.length === 0
          ? "it adds or changes no Vitest test file"
          : `it changes no test file the check can run: ${reasons.join(", and ")}`,
    };
  }
  return { kind: "run", tests, verification };
}

function testsIn({ tests }: RunPlan): string {
  return `tests (${tests.join(", ")})`;
}

function ranIn({ tests }: RunPlan, observed: Observed): ObservedTest[] {
  return observed.tests.filter(({ file }) => tests.includes(file));
}

function flaggedWithOutput(line: string, observed: Observed): Finding {
  return { kind: "flagged", line: withOutputTail(line, observed) };
}

const reasonLength = 300;

function firstLineOf(text: string): string {
  return text.split("\n").find((line) => line.trim().length > 0) ?? "";
}

function inParentheses(line: string): string {
  return line.trim().length === 0 ? "" : ` (${line.trim().slice(0, reasonLength)})`;
}

function reasonOf({ messages }: ObservedTest): string {
  return inParentheses(firstLineOf(messages[0] ?? ""));
}

function cannotJudge(named: string, because: string, where: string, observed: Observed): Finding {
  return {
    kind: "unjudged",
    line: withOutputTail(
      `${named}: cannot judge it, because ${because} ${where}, so nothing shows the tests fail without the fix.`,
      observed,
    ),
  };
}

function unjudgeable(
  named: string,
  plan: RunPlan,
  where: string,
  observed: Observed,
): Finding | undefined {
  const files = testsIn(plan);
  const { end } = observed;
  const stopped = end.kind !== "exited";
  const nothingRan = ranIn(plan, observed).length === 0;
  if (!stopped && !nothingRan) return undefined;
  const what = stopped
    ? `the run of its ${files} ${describeEnd(end)}${end.kind === "infrastructureFailed" ? inParentheses(firstLineOf(observed.output)) : ""}`
    : end.code === 0
      ? `Vitest ran none of its ${files}`
      : `the run of its ${files} errored before any test ran`;
  return cannotJudge(named, what, where, observed);
}

function unloadedAtCommit(named: string, plan: RunPlan, atCommit: Observed): Finding | undefined {
  const unloaded = ranIn(plan, atCommit).filter(({ collectionError }) => collectionError === true);
  if (unloaded.length === 0) return undefined;
  const files = unloaded.map((test) => `${test.file} cannot load${reasonOf(test)}`);
  return cannotJudge(named, files.join(", and "), "at the commit", atCommit);
}

function failureAtCommit(plan: RunPlan, observed: Observed): string {
  const { tests } = observed;
  const failed = tests.filter(({ state }) => state === "failed");
  const ofPlan = new Set(
    failed
      .filter(({ file }) => plan.tests.includes(file))
      .map((test) => `${testNameOf(test)}${reasonOf(test)}`),
  );
  if (ofPlan.size > 0) {
    return `not every one of its ${testsIn(plan)} passes at the commit, where ${[...ofPlan].join(", ")} fails.`;
  }
  const beside = new Set(
    failed.flatMap(({ file, name }) => {
      const takenFor = plan.tests.filter((test) => file.toLowerCase().includes(test.toLowerCase()));
      const named = testNameOf({ file, name });
      return takenFor.length === 0
        ? []
        : [`${named}, in a file Vitest's path filter took for ${takenFor.join(" and ")}`];
    }),
  );
  const run = `the run of its ${testsIn(plan)} ${describeEnd(observed.end)} at the commit`;
  return beside.size > 0
    ? `${run}, where none of them failed, but these tests did: ${[...beside].join("; ")}.`
    : `${run}, though none of them failed.`;
}

export function commitFindingOf(
  named: string,
  plan: RunPlan,
  atCommit: Observed,
): Finding | undefined {
  const { end } = atCommit;
  const passed = end.kind === "exited" && end.code === 0;
  if (passed && ranIn(plan, atCommit).length === 0) {
    return {
      kind: "skipped",
      line: `${named}: skipped, because Vitest runs none of its ${testsIn(plan)}.`,
    };
  }
  const unjudged =
    unjudgeable(named, plan, "at the commit", atCommit) ?? unloadedAtCommit(named, plan, atCommit);
  if (unjudged !== undefined) return unjudged;
  if (!passed) {
    return flaggedWithOutput(`${named}: ${failureAtCommit(plan, atCommit)}`, atCommit);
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
      line: `${named}: ${testNameOf(proof)} passes at the commit and fails on its parent.`,
    };
  }
  return {
    kind: "flagged",
    line: `${named} is a fix with no test that passes at the commit and fails on its parent with only the commit's verification files applied: each of its ${testsIn(plan)} that passes at the commit passes on its parent too, or its file cannot load there, which never counts. Add a test that fails without the fix's change to its sources.`,
  };
}
