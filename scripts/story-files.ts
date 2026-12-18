import { join, relative } from "node:path";
import storybook from "#/apps/storybook/.storybook/main.ts";
import { git, pathsIn } from "#/scripts/git.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const configDirectory = join(repositoryRoot, "apps/storybook/.storybook");
const unreadStories =
  "apps/storybook/.storybook/main.ts: write stories as a list of glob strings, the one form storyFiles reads.";

function trackedPathspecOf(entry: unknown): string {
  if (typeof entry !== "string") throw new Error(unreadStories);
  return `:(glob)${relative(repositoryRoot, join(configDirectory, entry))}`;
}

function trackedPathspecs(stories: unknown): string[] {
  if (!Array.isArray(stories)) throw new Error(unreadStories);
  return stories.map(trackedPathspecOf);
}

export const storyFiles: readonly string[] = pathsIn(
  git(["-C", repositoryRoot, "ls-files", "-z", "--", ...trackedPathspecs(storybook.stories)]),
).sort();
