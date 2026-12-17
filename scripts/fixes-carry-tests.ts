import { matchesGlob } from "node:path";
import { type Commit, commitsBetween, hunksOf, isMerge } from "#/scripts/git.ts";

export const testFiles = "**/*.test.{ts,tsx,mjs}";
const typeTestFiles = "**/*-types.test.{ts,tsx}";
const rulesFile = "AGENTS.md";
const ruleRow = /^\| ([a-z0-9]+(?:-[a-z0-9]+)*) \|/;
const ruleTag = /["'`]rule:([a-z0-9]+(?:-[a-z0-9]+)*)["'`]/g;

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

const fixType = /^fix(\([^()]*\))?!?:/;

export function isVerificationFile(path: string): boolean {
  return verificationFiles.some((pattern) => matchesGlob(path, pattern));
}

function isFix(subject: string): boolean {
  return fixType.test(subject);
}

export function nonMergeFixesBetween(base: string, head: string): Commit[] {
  return commitsBetween(base, head).filter((commit) => !isMerge(commit) && isFix(commit.subject));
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

type ChangedFix = Pick<Commit, "sha" | "subject" | "files"> & { diff: string };

function rowsIn(lines: readonly string[]): Set<string> {
  return new Set(lines.flatMap((line) => ruleRow.exec(line)?.slice(1) ?? []));
}

function rowsTaggedByItsTests({ diff }: ChangedFix): string[] {
  const hunks = hunksOf(diff);
  const rows = hunks.filter(({ file }) => file === rulesFile);
  const kept = rowsIn(rows.flatMap(({ removed }) => removed));
  const tags = new Set(
    hunks
      .filter(({ file }) => matchesGlob(file, testFiles))
      .flatMap(({ added }) =>
        added.flatMap((line) => [...line.matchAll(ruleTag)].map(([, id]) => id)),
      ),
  );
  return [...rowsIn(rows.flatMap(({ added }) => added))].filter(
    (id) => !kept.has(id) && tags.has(id),
  );
}

function onlyTypeTests({ files }: ChangedFix): string[] {
  const tests = files.filter((file) => matchesGlob(file, testFiles));
  return tests.length > 0 && tests.every((file) => matchesGlob(file, typeTestFiles)) ? tests : [];
}

export function fixesFailsFirstCannotCredit(commits: readonly ChangedFix[]): string[] {
  return commits
    .filter(({ subject }) => isFix(subject))
    .flatMap((commit) => {
      const named = `${commit.sha.slice(0, 7)} "${commit.subject}" is a fix that fails-first cannot credit`;
      const rows = rowsTaggedByItsTests(commit).map(
        (id) =>
          `${named}: a test it changes is tagged rule:${id}, a row this same commit adds to ${rulesFile}, so the test cannot load on the parent. Land the row and its test in an earlier commit that is not a fix, or type this commit feat.`,
      );
      const typeTests = onlyTypeTests(commit);
      return typeTests.length === 0
        ? rows
        : [
            ...rows,
            `${named}: its only tests, ${typeTests.join(", ")}, are type tests, which pass on the parent at run time. Add a test that fails at run time without the fix, or type this commit feat.`,
          ];
    });
}
