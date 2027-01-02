import { matchesGlob } from "node:path";
import { type Commit, commitsBetween, git, hunksOf, isMerge } from "#/scripts/git.ts";

export const testFiles = "**/*.test.{ts,tsx,mjs}";
const typeTestFiles = "**/*-types.test.{ts,tsx}";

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
  return withoutRevertedFixes(commitsBetween(base, head, ...leftOut)).filter(
    (commit) => !isMerge(commit) && isFix(commit.subject),
  );
}

const wholeDiff = ["diff-tree", "-p", "--binary", "--no-renames", "--no-ext-diff", "--no-textconv"];

function contentOfDiff(from: string, to: string): string | undefined {
  const diff = Buffer.from(git([...wholeDiff, from, to]));
  return git(["patch-id", "--verbatim"], { input: diff }).split(" ")[0] || undefined;
}

export function withoutRevertedFixes(newestFirst: readonly Commit[]): Commit[] {
  const undoneLater: (string | undefined)[] = [];
  return newestFirst.filter((commit) => {
    if (isMerge(commit)) return true;
    if (typeOf(commit.subject) === "revert") {
      undoneLater.push(contentOfDiff(commit.sha, `${commit.sha}^`));
      return true;
    }
    if (!isFix(commit.subject) || undoneLater.length === 0) return true;
    const made = contentOfDiff(`${commit.sha}^`, commit.sha);
    return made === undefined || !undoneLater.includes(made);
  });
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

function whyTestsCannotFail({ diff }: ChangedFix): string[] {
  const hunks = hunksOf(diff);
  const changesASpec = hunks.some(
    ({ file, deleted }) =>
      !deleted && specSuites.some(({ documents }) => matchesGlob(file, documents)),
  );
  if (changesASpec) return [];
  const tests = hunks
    .filter(({ file, deleted }) => !deleted && matchesGlob(file, testFiles))
    .map(({ file }) => file);
  return tests.every((file) => matchesGlob(file, typeTestFiles))
    ? [...new Set(tests)].map((file) => `${file} is a type test, which passes there at run time`)
    : [];
}

export function fixesFailsFirstCannotCredit(commits: readonly ChangedFix[]): string[] {
  return commits
    .filter(({ subject }) => isFix(subject))
    .flatMap((commit) => {
      const reasons = whyTestsCannotFail(commit);
      return reasons.length === 0
        ? []
        : [
            `${commit.sha.slice(0, 7)} "${commit.subject}" is a fix that fails-first cannot credit, since no test it changes can fail on its parent: ${reasons.join("; ")}. Add a test that fails at run time without the fix, or type this commit feat.`,
          ];
    });
}
