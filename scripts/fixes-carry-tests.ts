import { matchesGlob } from "node:path";
import { type Commit, commitsBetween, hunksOf, isMerge } from "#/scripts/git.ts";
import { ruleIdOfRow, ruleTag, ruleTagsIn } from "#/scripts/rules-table.ts";

export const testFiles = "**/*.test.{ts,tsx,mjs}";
const typeTestFiles = "**/*-types.test.{ts,tsx}";
const rulesFile = "AGENTS.md";

export const verificationFiles = [
  ".agents/skills/*/checks.ts",
  testFiles,
  "**/*.stories.tsx",
  "**/tests/**",
  "apps/storybook/fixtures/**",
  "packages/*/fixtures/**",
  "packages/*/spec/**",
  "scripts/expected-values.ts",
] as const;

export const specSuites = [
  {
    documents: "packages/core/spec/*.ts",
    test: "packages/core/tests/component-spec.browser.test.ts",
    suite: "function specs",
  },
  {
    documents: "packages/core/spec/look/*.ts",
    test: "packages/core/tests/visual-spec.browser.test.ts",
    suite: "look specs",
  },
  {
    documents: "packages/primitives/spec/*.ts",
    test: "packages/primitives/tests/primitive-spec.browser.test.ts",
    suite: "primitive specs >",
  },
  {
    documents: "packages/primitives/spec/*.ts",
    test: "packages/primitives/tests/primitive-spec.test.ts",
    suite: "primitive specs (server) >",
  },
] as const;

const subjectType = /^(\w+)(?:\([^()]*\))?!?:/;

export function isVerificationFile(path: string): boolean {
  return verificationFiles.some((pattern) => matchesGlob(path, pattern));
}

export function typeOf(subject: string): string | undefined {
  return subjectType.exec(subject)?.[1];
}

function isFix(subject: string): boolean {
  return typeOf(subject) === "fix";
}

export function nonMergeFixesBetween(
  base: string,
  head: string,
  ...leftOut: readonly string[]
): Commit[] {
  return commitsBetween(base, head, ...leftOut).filter(
    (commit) => !isMerge(commit) && isFix(commit.subject),
  );
}

export function fixesWithoutATest(
  commits: readonly Pick<Commit, "sha" | "subject" | "files">[],
): string[] {
  return commits
    .filter(({ subject, files }) => isFix(subject) && !files.some(isVerificationFile))
    .map(
      ({ sha, subject }) =>
        `${sha.slice(0, 7)} "${subject}" is a fix that changes no file of verificationFiles in scripts/fixes-carry-tests.ts. Add the test that fails before the fix to the same commit.`,
    );
}

type ChangedFix = Pick<Commit, "sha" | "subject"> & { diff: string };

function rowsIn(lines: readonly string[]): Set<string> {
  return new Set(lines.flatMap((line) => ruleIdOfRow(line) ?? []));
}

function whyTestsCannotFail({ diff }: ChangedFix): string[] {
  const hunks = hunksOf(diff);
  const changesASpec = hunks.some(
    ({ file, deleted }) =>
      !deleted && specSuites.some(({ documents }) => matchesGlob(file, documents)),
  );
  if (changesASpec) return [];
  const rows = hunks.filter(({ file }) => file === rulesFile);
  const kept = rowsIn(rows.flatMap(({ removed }) => removed));
  const addedRows = new Set(
    [...rowsIn(rows.flatMap(({ added }) => added))].filter((id) => !kept.has(id)),
  );
  const tests = Map.groupBy(
    hunks.filter(({ file, deleted }) => !deleted && matchesGlob(file, testFiles)),
    ({ file }) => file,
  );
  const reasons = [...tests].map(([file, changed]) => {
    const tags = changed
      .flatMap(({ added }) => added.flatMap(ruleTagsIn))
      .filter((id) => addedRows.has(id));
    if (tags.length > 0) {
      return `${file} is tagged ${[...new Set(tags)].map(ruleTag).join(", ")}, which this same commit adds to ${rulesFile}, so it cannot load there`;
    }
    return matchesGlob(file, typeTestFiles)
      ? `${file} is a type test, which passes there at run time`
      : undefined;
  });
  return reasons.every((reason): reason is string => reason !== undefined) ? reasons : [];
}

export function fixesFailsFirstCannotCredit(commits: readonly ChangedFix[]): string[] {
  return commits
    .filter(({ subject }) => isFix(subject))
    .flatMap((commit) => {
      const reasons = whyTestsCannotFail(commit);
      return reasons.length === 0
        ? []
        : [
            `${commit.sha.slice(0, 7)} "${commit.subject}" is a fix that fails-first cannot credit, since no test it changes can fail on its parent: ${reasons.join("; ")}. Add a test that fails at run time without the fix, land a new row and its test in an earlier commit that is not a fix, or type this commit feat.`,
          ];
    });
}
