import { expect, test } from "vite-plus/test";
import {
  componentPatterns,
  mostComponentsInOneRun,
  partPatterns,
} from "#/scripts/component-parts.ts";
import { storyFiles } from "#/scripts/story-files.ts";

const anywhere = (names: string) => `.*\\b${names}\\b`;

function partsOfTest(patterns: readonly string[], name: string): number[] {
  return patterns.flatMap((pattern, part) => (new RegExp(pattern).test(name) ? [part] : []));
}

test("each test that names a component runs in one part, by its whole name, and a test that names none runs in the first", () => {
  const patterns = partPatterns(["Grid", "GridCol", "Tab", "Tabs"], 2, anywhere);

  expect(patterns).toHaveLength(2);
  expect(partsOfTest(patterns, "the configurator of Grid starts")).toEqual([0]);
  expect(partsOfTest(patterns, "the configurator of GridCol starts")).toEqual([1]);
  expect(partsOfTest(patterns, "the configurator of Tabs starts")).toEqual([1]);
  expect(partsOfTest(patterns, "a component with no story, Unheard, starts")).toEqual([0]);
});

test("one part holds every test", () => {
  const patterns = partPatterns(["Grid", "Tabs"], 2, anywhere);

  expect(patterns).toHaveLength(1);
  expect(partsOfTest(patterns, "the configurator of Tabs starts")).toEqual([0]);
});

test("the parts of a skill grow in number with the components, not in size", () => {
  expect(componentPatterns(anywhere)).toHaveLength(
    Math.ceil(storyFiles.length / mostComponentsInOneRun),
  );
});
