import { existsSync } from "node:fs";

const name = process.env.OSECHI_MUTATED_PACKAGE ?? "form";
const mutated = `packages/${name}`;
const testsReadTheBuild = existsSync(`${mutated}/tests/built-dist.d.ts`);
const unseenByTheirOwnTests: Readonly<Record<string, readonly string[]>> = {
  dates: ["packages/dates/src/**/*.tsx", "packages/dates/src/**/*.variables.ts"],
};

export default {
  testRunner: "vitest",
  vitest: { pool: "forks", related: !testsReadTheBuild },
  dryRunTimeoutMinutes: 20,
  timeoutMS: 30_000,
  plugins: ["@stryker-mutator/vitest-runner", "./scripts/stylex-ignorer.ts"],
  ignorers: ["stylex"],
  mutate: [
    `${mutated}/src/**/*.{ts,tsx}`,
    ...(unseenByTheirOwnTests[name] ?? []).map((files) => `!${files}`),
  ],
  ignorePatterns: [
    ".agents",
    ".claude",
    "{apps,packages}/*/tests/**/*.test.{ts,tsx}",
    `!${mutated}/tests/**`,
    "apps/storybook/src/**/*.stories.tsx",
    ...(testsReadTheBuild ? ["tests/**/*.test.ts", `!tests/formal-${name}*.test.ts`] : []),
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
