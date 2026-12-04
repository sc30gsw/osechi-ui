import { matchesGlob } from "node:path";
import { isVerificationFile } from "#/scripts/fixes-carry-tests.ts";
import type { ObservedTest } from "#/scripts/skill-checks.ts";

export type FixCommit = {
  readonly sha: string;
  readonly subject: string;
  readonly kept: readonly string[];
  readonly deleted: readonly string[];
};

type Trial =
  | {
      readonly kind: "run";
      readonly written: readonly string[];
      readonly deleted: readonly string[];
      readonly tests: readonly string[];
      readonly sources: "code" | "Markdown";
    }
  | { readonly kind: "skip"; readonly reason: string };

export type RunTrial = Extract<Trial, { kind: "run" }>;

export type TrialRun = {
  readonly timedOut: boolean;
  readonly tests: readonly ObservedTest[] | undefined;
};

type Finding = { readonly ok: boolean; readonly line: string };

const testFile = "**/*.test.{ts,tsx,mjs}";
const testsThatNeedTheirWholeRun = ["apps/storybook/tests/story-spec.test.ts"];
export const otherEngines = ["!*(firefox)", "!*(webkit)"] as const;

export function trialOf({ kept, deleted }: FixCommit): Trial {
  const sources = [...kept, ...deleted].filter((path) => !isVerificationFile(path));
  if (sources.length === 0) {
    return {
      kind: "skip",
      reason: "it changes only verification files, so its parent has the same sources",
    };
  }
  const tests = kept.filter(
    (path) => matchesGlob(path, testFile) && !testsThatNeedTheirWholeRun.includes(path),
  );
  if (tests.length === 0) {
    return {
      kind: "skip",
      reason: `it adds or changes no test file that Vitest runs alone (${testsThatNeedTheirWholeRun.join(", ")} runs only after the stories projects)`,
    };
  }
  return {
    kind: "run",
    written: kept.filter(isVerificationFile),
    deleted: deleted.filter(isVerificationFile),
    tests,
    sources: sources.every((path) => path.endsWith(".md")) ? "Markdown" : "code",
  };
}

export function findingOf(named: string, trial: RunTrial, { timedOut, tests }: TrialRun): Finding {
  const files = `tests (${trial.tests.join(", ")})`;
  if (timedOut) return { ok: false, line: `${named}: its ${files} timed out on its parent.` };
  if (tests === undefined) {
    return { ok: false, line: `${named}: its ${files} wrote no Vitest report on its parent.` };
  }
  if (tests.some(({ state }) => state === "failed")) {
    return { ok: true, line: `${named}: its ${files} fail on its parent.` };
  }
  const passed = tests.filter(({ state }) => state === "passed").length;
  if (passed === 0) return { ok: false, line: `${named}: its ${files} ran no test on its parent.` };
  if (trial.sources === "Markdown") {
    return {
      ok: true,
      line: `${named}: its ${files} pass on its parent, and outside verification files it changes only Markdown.`,
    };
  }
  return {
    ok: false,
    line: `${named} is a fix whose ${files} pass on its parent with only the commit's verification files applied: all ${passed} passed. Add a test that fails without the fix's change to its sources.`,
  };
}
