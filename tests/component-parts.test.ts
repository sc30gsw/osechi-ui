import { expect, test } from "vite-plus/test";
import { partPatterns, specSections, storyNames } from "#/scripts/component-parts.ts";
import { importChecks } from "#/scripts/skill-checks.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const names = ["Grid", "GridCol", "Tab", "Tabs"];

function partsThatRun(patterns: readonly string[], test: string): number[] {
  return patterns.flatMap((pattern, part) => (new RegExp(pattern).test(test) ? [part] : []));
}

test("a test runs in the part of the component it names, by its whole name, and in the first part when it names none", () => {
  const patterns = partPatterns(names, 2, (part) => `.*\\b${part}\\b`);

  expect(
    ["Grid", "GridCol", "Tab", "Tabs", "Unheard"].map((name) =>
      partsThatRun(patterns, `the configurator of ${name} starts unchanged`),
    ),
  ).toEqual([[0], [1], [0], [1], [0]]);
});

test("names that fit in one part make one part, which runs every test", () => {
  const patterns = partPatterns(names, 4, (part) => `.*\\b${part}\\b`);

  expect(patterns).toHaveLength(1);
  expect(partsThatRun(patterns, "the configurator of Tabs starts unchanged")).toEqual([0]);
});

test.each([
  {
    skill: "verify-configurator",
    components: storyNames,
    titleOf: (name: string) => `the configurator of ${name} starts`,
  },
  {
    skill: "verify-component-spec",
    components: specSections,
    titleOf: (name: string) => `function specs > ${name} > takes a Button and a Modal`,
  },
])(
  "$skill runs the tests of a component, new ones too, once in each engine",
  async ({ skill, components, titleOf }) => {
    const { run } = await importChecks(repositoryRoot, skill);
    const patterns = new Set(
      run.flatMap((step) => ("testNamePattern" in step ? (step.testNamePattern ?? []) : [])),
    );

    expect(patterns.size).toBeGreaterThan(1);
    for (const name of [...components, "Unheard"]) {
      expect(partsThatRun([...patterns], titleOf(name)), name).toHaveLength(1);
    }
  },
);
