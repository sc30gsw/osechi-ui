import { globSync } from "node:fs";
import { basename } from "node:path";
import { repositoryRoot } from "#/scripts/repository.ts";
import { partsOf, storyFiles } from "#/scripts/story-files.ts";
import { storyNameOf } from "#/scripts/story-name.ts";

export const storyNames = storyFiles.map(storyNameOf);

export const specSections = globSync("packages/core/spec/registry/*.ts", { cwd: repositoryRoot })
  .map((file) => basename(file, ".ts"))
  .sort();

export function partPatterns(
  names: readonly string[],
  most: number,
  patternOf: (names: string) => string,
): readonly string[] {
  const [, ...others] = partsOf(names, most);
  const patternsOf = (part: readonly string[]) => patternOf(`(?:${part.join("|")})`);
  if (others.length === 0) return ["^"];
  return [`^(?!${patternsOf(others.flat())})`, ...others.map((part) => `^${patternsOf(part)}`)];
}
