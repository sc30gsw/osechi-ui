import { matchesGlob } from "node:path";
import {
  type Commit,
  commitsBetween,
  git,
  gitFailure,
  gitRun,
  gitRunBytes,
  hunksOf,
  isMerge,
} from "#/scripts/git.ts";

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
  const args = [...wholeDiff, from, to];
  const { stdout, ...run } = gitRunBytes(args);
  if (run.status !== 0) throw gitFailure(args, { ...run, stdout: "" });
  return git(["patch-id", "--verbatim"], { input: stdout }).split(" ")[0] || undefined;
}

const isBefore = (sha: string, later: string) =>
  gitRun(["merge-base", "--is-ancestor", sha, later]).status === 0;

const revertSubject = /^(?:revert|reapply)\b/i;

export function withoutRevertedFixes(newestFirst: readonly Commit[]): Commit[] {
  const standing: { sha: string; undoes: string | undefined }[] = [];
  const undone = new Set<Commit>();
  for (const commit of newestFirst) {
    const isRevert = revertSubject.test(commit.subject);
    if (isMerge(commit) || (!isRevert && !isFix(commit.subject))) continue;
    const made = standing.length === 0 ? undefined : contentOfDiff(`${commit.sha}^`, commit.sha);
    const undoneBy = standing.findIndex(
      ({ sha, undoes }) => made !== undefined && undoes === made && isBefore(commit.sha, sha),
    );
    if (undoneBy !== -1) {
      standing.splice(undoneBy, 1);
      undone.add(commit);
    } else if (isRevert) {
      standing.push({ sha: commit.sha, undoes: contentOfDiff(commit.sha, `${commit.sha}^`) });
    }
  }
  return newestFirst.filter((commit) => !undone.has(commit) || !isFix(commit.subject));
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
