import { existsSync, globSync } from "node:fs";

const name = process.env.OSECHI_MUTATED_PACKAGE ?? "form";
const mutated = `packages/${name}`;
const everySource = `${mutated}/src/**/*.{ts,tsx}`;
const mutatedPart = process.env.OSECHI_MUTATED_PART || "1/1";
const [part, parts] = mutatedPart.split("/").map(Number);
const inThisPart = globSync(everySource, { cwd: import.meta.dirname })
  .toSorted()
  .filter((_file, index) => index % parts === part - 1);
if (inThisPart.length === 0) {
  throw new Error(
    `Part "${mutatedPart}" of ${mutated} has no file. Give OSECHI_MUTATED_PART a part and the number of parts, such as 2/4.`,
  );
}
const testsReadTheBuild = existsSync(`${mutated}/tests/built-dist.d.ts`);
const unseenByTheirOwnTests: Readonly<Record<string, readonly string[]>> = {
  dates: ["packages/dates/src/**/*.tsx", "packages/dates/src/**/*.variables.ts"],
};
const testsOfOtherFilesThanTheCopyHolds: Readonly<Record<string, readonly string[]>> = {
  core: [
    "packages/core/tests/build-declarations.test.ts",
    "packages/core/tests/extension-build.test.ts",
    "packages/core/tests/token-contrast.test.ts",
  ],
};

export default {
  testRunner: "vitest",
  vitest: { pool: "forks", related: !testsReadTheBuild },
  dryRunTimeoutMinutes: 45,
  timeoutMS: 30_000,
  plugins: ["@stryker-mutator/vitest-runner", "./scripts/stylex-ignorer.ts"],
  ignorers: ["stylex"],
  ignoreStatic: name === "core",
  mutate: [
    ...(parts === 1 ? [everySource] : inThisPart),
    ...(unseenByTheirOwnTests[name] ?? []).map((files) => `!${files}`),
  ],
  ignorePatterns: [
    ".agents",
    ".claude",
    "{apps,packages}/*/tests/**/*.test.{ts,tsx}",
    `!${mutated}/tests/**`,
    "apps/storybook/src/**/*.stories.tsx",
    ...(testsReadTheBuild ? ["tests/**/*.test.ts", `!tests/formal-${name}*.test.ts`] : []),
    ...(testsOfOtherFilesThanTheCopyHolds[name] ?? []),
  ],
  ...(testsReadTheBuild && {
    symlinkNodeModules: false,
    buildCommand: "node scripts/build-mutated-package.ts",
  }),
  reporters: ["clear-text", "progress", "html", "json"],
  incrementalFile: `reports/mutation/${name}.incremental.json`,
  jsonReporter: { fileName: `reports/mutation/${name}.json` },
  htmlReporter: { fileName: `reports/mutation/${name}.html` },
  clearTextReporter: { logTests: false, reportTests: false },
};
