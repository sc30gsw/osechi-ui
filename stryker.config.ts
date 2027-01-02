import { existsSync, globSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { unreachedComponentsVariable } from "#/scripts/repository.ts";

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
const componentSpecTest = "packages/core/tests/component-spec.browser.test.ts";
const hasBrowserTests = globSync(`${mutated}/tests/**/*.browser.test.{ts,tsx}`).length > 0;
const components = globSync(`${mutated}/src/*.tsx`).map((file) =>
  basename(file, ".tsx").replaceAll(/(?:^|-)[a-z]/g, (start) => start.slice(-1).toUpperCase()),
);
const namesAComponent = new RegExp(String.raw`\b(?:${components.join("|")})\b`);
const testsInCore =
  hasBrowserTests || components.length === 0
    ? []
    : globSync("packages/core/tests/*.test.{ts,tsx}").filter(
        (file) => file === componentSpecTest || namesAComponent.test(readFileSync(file, "utf8")),
      );
if (testsInCore.length > 0) {
  process.env[unreachedComponentsVariable] = globSync("packages/core/spec/registry/*.ts")
    .map((file) => basename(file, ".ts"))
    .filter((component) => !components.includes(component))
    .join(" ");
}
const formalTests = globSync("tests/formal-*.test.ts").filter((file) =>
  readFileSync(file, "utf8").includes(`/packages/${name}/src/`),
);
const testsReadTheBuild = existsSync(`${mutated}/tests/built-dist.d.ts`) || testsInCore.length > 0;
const testsOfOtherFilesThanTheCopyHolds: Readonly<Record<string, readonly string[]>> = {
  core: [
    "packages/core/tests/build-declarations.test.ts",
    "packages/core/tests/extension-build.test.ts",
    "packages/core/tests/token-contrast.test.ts",
  ],
  dates: ["packages/dates/tests/functions-entry.test.ts"],
};

export default {
  testRunner: "vitest",
  vitest: { pool: "forks", related: !testsReadTheBuild },
  dryRunTimeoutMinutes: 45,
  timeoutMS: 30_000,
  plugins: ["@stryker-mutator/vitest-runner", "./scripts/stylex-ignorer.ts"],
  ignorers: ["stylex"],
  ignoreStatic: name === "core" || testsInCore.length > 0,
  mutate: parts === 1 ? [everySource] : inThisPart,
  ignorePatterns: [
    ".agents",
    ".claude",
    "{apps,packages}/*/tests/**/*.test.{ts,tsx}",
    `!${mutated}/tests/**`,
    ...testsInCore.map((file) => `!${file}`),
    "apps/storybook/src/**/*.stories.tsx",
    ...(testsReadTheBuild ? ["tests/**/*.test.ts", ...formalTests.map((file) => `!${file}`)] : []),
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
