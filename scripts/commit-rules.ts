import { join } from "node:path";
import { type CliOptions, startVitest } from "vite-plus/test/node";
import { repositoryRoot } from "#/scripts/repository.ts";
import { packagesBuiltFirst } from "#/tests/support/project-setups.ts";
import root from "#/vite.config.ts";

export const slowRuleFiles = [
  "tests/property-runner.test.ts",
  "tests/rules/added-parts.test.ts",
  "tests/rules/component-props.test.ts",
  "tests/rules/library-conventions.test.ts",
  "tests/rules/library-declarations.test.ts",
  "tests/rules/library-modules.test.ts",
  "tests/rules/osechi-lint.test.ts",
  "tests/rules/playground-examples.test.ts",
  "tests/rules/playground-verification-conventions.test.ts",
  "tests/rules/primitive-conventions.test.ts",
  "tests/rules/script-files.test.ts",
  "tests/rules/spec-growth.test.ts",
  "tests/rules/workspace-rules.test.ts",
];

export const slowRuleFileSeconds = 8;

const packageBuild = packagesBuiltFirst.filter((file) => file.endsWith("build-packages.ts"));

type RulesProject = {
  readonly include: readonly string[];
  readonly globalSetup: readonly string[];
  readonly setupFiles: readonly string[];
};

function strings(value: unknown): string[] {
  return [value].flat().filter((item) => typeof item === "string");
}

function rulesProject(): RulesProject {
  const test = (root.test?.projects ?? [])
    .map((project): unknown => (typeof project === "object" ? Reflect.get(project, "test") : {}))
    .find((each) => Object(each).name === "rules");
  if (test === undefined) throw new Error("vite.config.ts names no project rules.");
  return {
    include: strings(Reflect.get(Object(test), "include")),
    globalSetup: strings(Reflect.get(Object(test), "globalSetup")).filter(
      (file) => !packageBuild.some((build) => file === join(repositoryRoot, build)),
    ),
    setupFiles: strings(Reflect.get(Object(test), "setupFiles")),
  };
}

export function commitRulesOptions(): CliOptions {
  const { include, globalSetup, setupFiles } = rulesProject();
  return {
    config: false,
    root: repositoryRoot,
    run: true,
    watch: false,
    environment: "node",
    include: [...include],
    exclude: slowRuleFiles,
    globalSetup: [...globalSetup],
    setupFiles: [...setupFiles],
    strictTags: root.test?.strictTags,
    env: root.test?.env,
    testTimeout: root.test?.testTimeout,
    hookTimeout: root.test?.hookTimeout,
  };
}

if (import.meta.main) {
  const vitest = await startVitest([], commitRulesOptions());
  await vitest.close();
}
