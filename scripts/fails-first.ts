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

export type Trial = { readonly atCommit: Observed; readonly onParent: Observed };

type Finding = { readonly ok: boolean; readonly line: string };

const storySpec = "apps/storybook/tests/story-spec.test.ts";
const outputLinesShown = 20;

export function planOf({ files }: Commit): Plan {
  const sources = files.filter((path) => !isVerificationFile(path));
  if (sources.length === 0) {
    return {
      kind: "skip",
      reason: "it changes only verification files, so its parent has the same sources",
    };
  }
  if (sources.every((path) => path.endsWith(".md"))) {
    return {
      kind: "skip",
      reason: "outside verification files it changes only Markdown, which no test need read",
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

export function findingOf(
  named: string,
  { tests }: RunPlan,
  { atCommit, onParent }: Trial,
): Finding {
  const files = `tests (${tests.join(", ")})`;
  const ran = (observed: Observed) => observed.tests.filter(({ file }) => tests.includes(file));
  const sameTest = (one: ObservedTest, other: ObservedTest) =>
    one.file === other.file && one.name === other.name;
  if (!atCommit.infrastructureFailure && atCommit.exit === 0 && ran(atCommit).length === 0) {
    return { ok: true, line: `${named}: skipped, because Vitest runs none of its ${files}.` };
  }
  for (const [where, observed] of [
    ["at the commit", atCommit],
    ["on its parent", onParent],
  ] as const) {
    if (observed.timedOut || observed.exit === null) {
      return { ok: false, line: `${named}: its ${files} timed out ${where}.` };
    }
    if (observed.infrastructureFailure || ran(observed).length === 0) {
      const what = observed.infrastructureFailure
        ? `could not install the dependencies of its ${files} ${where}`
        : `the run of its ${files} errored before any test ran ${where}`;
      return {
        ok: false,
        line: `${named}: ${what}, so nothing shows the tests fail without the fix. The end of its output:\n${tailOf(observed.output)}`,
      };
    }
  }
  const passing = ran(atCommit).filter(({ state }) => state === "passed");
  if (passing.length === 0) {
    return { ok: false, line: `${named}: none of its ${files} passes at the commit.` };
  }
  const proof = ran(onParent).find(
    (test) =>
      test.state === "failed" &&
      test.collectionError !== true &&
      passing.some((passed) => sameTest(passed, test)),
  );
  if (proof !== undefined) {
    return {
      ok: true,
      line: `${named}: ${proof.file} > ${proof.name} passes at the commit and fails on its parent.`,
    };
  }
  return {
    ok: false,
    line: `${named} is a fix with no test that passes at the commit and fails on its parent with only the commit's verification files applied: none of the ${passing.length} of its ${files} that pass at the commit fails there, and a file that cannot load there never counts. Add a test that fails without the fix's change to its sources.`,
  };
}
