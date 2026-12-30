import { basename } from "node:path";
import { partsOf, storyFiles } from "#/scripts/story-files.ts";

export const mostComponentsInOneRun = 80;

export type PatternOf = (names: string) => string;

export function partPatterns(
  names: readonly string[],
  most: number,
  patternOf: PatternOf,
): readonly string[] {
  const [, ...others] = partsOf(names, most);
  const patternsOf = (part: readonly string[]) => patternOf(`(?:${part.join("|")})`);
  if (others.length === 0) return ["^"];
  return [`^(?!${patternsOf(others.flat())})`, ...others.map((part) => `^${patternsOf(part)}`)];
}

const storyNames = storyFiles.map((file) => basename(file, ".stories.tsx"));

export function componentPatterns(patternOf: PatternOf): readonly string[] {
  return partPatterns(storyNames, mostComponentsInOneRun, patternOf);
}
