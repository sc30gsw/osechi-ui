import { matchesGlob } from "node:path";
import { commitsBetween } from "#/scripts/git.ts";

export type Commit = { sha: string; subject: string; files: string[] };

export const testFiles = "**/*.test.{ts,tsx,mjs}";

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
  return commitsBetween(base, head).filter(
    ({ subject, parents }) => parents.length < 2 && isFix(subject),
  );
}

export function fixesWithoutATest(commits: readonly Commit[]): string[] {
  return commits
    .filter(({ subject, files }) => isFix(subject) && !files.some(isVerificationFile))
    .map(
      ({ sha, subject }) =>
        `${sha.slice(0, 7)} "${subject}" is a fix that changes no file of verificationFiles in scripts/fixes-carry-tests.ts. Add the test that fails before the fix to the same commit.`,
    );
}
