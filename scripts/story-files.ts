import { join, matchesGlob, relative } from "node:path";
import storybook from "#/apps/storybook/.storybook/main.ts";
import { git, pathsIn } from "#/scripts/git.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const configDirectory = join(repositoryRoot, "apps/storybook/.storybook");
const unreadStories =
  "apps/storybook/.storybook/main.ts: write stories as a list of glob strings, the one form storyFiles reads.";

function patternOf(entry: unknown): string {
  if (typeof entry !== "string") throw new Error(unreadStories);
  return relative(repositoryRoot, join(configDirectory, entry));
}

function patternsOf(stories: unknown): string[] {
  if (!Array.isArray(stories)) throw new Error(unreadStories);
  return stories.map(patternOf);
}

export function trackedFilesIn(root: string): string[] {
  return pathsIn(git(["-C", root, "ls-files", "-z", "--deduplicate"]));
}

export function storyFilesOf(patterns: readonly string[], tracked: readonly string[]): string[] {
  return tracked.filter((file) => patterns.some((pattern) => matchesGlob(file, pattern))).sort();
}

export const storyFiles: readonly string[] = storyFilesOf(
  patternsOf(storybook.stories),
  trackedFilesIn(repositoryRoot),
);
