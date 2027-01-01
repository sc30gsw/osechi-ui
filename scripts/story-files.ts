import { basename, join, matchesGlob, relative } from "node:path";
import storybook from "#/apps/storybook/.storybook/main.ts";
import { git, pathsIn } from "#/scripts/git.ts";
import { repositoryRoot, type StoriesJudged } from "#/scripts/repository.ts";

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

export const mostStoryFilesInOneWebkit = 40;
export const mostStoryFilesInOneFirefox = 80;
export const mostStoryFilesInOneChromium = 60;

export function partsOf(
  files: readonly string[],
  most: number = mostStoryFilesInOneWebkit,
): readonly (readonly string[])[] {
  const count = Math.ceil(files.length / most);
  return Array.from({ length: count }, (_, part) => files.filter((_, at) => at % count === part));
}

function storyRunOf(files: readonly string[], projects: readonly string[]) {
  return { tool: "vitest" as const, files, projects, timeoutMs: 1_200_000 };
}

export const webkitStoryRuns = partsOf(storyFiles).map((files) =>
  storyRunOf(files, ["stories*(webkit)"]),
);

export const webkitStoryShards = webkitStoryRuns.map((_, at, { length }) => `${at + 1}/${length}`);

export const firefoxStoryRuns = partsOf(storyFiles, mostStoryFilesInOneFirefox).map((files) =>
  storyRunOf(files, ["stories*(firefox)"]),
);

export function storyNameOf(file: string): string {
  return basename(file, ".stories.tsx");
}

function judgingOnly(played: readonly string[]): Required<StoriesJudged> {
  return {
    playedStories: played,
    unreachedComponents: storyFiles.filter((file) => !played.includes(file)).map(storyNameOf),
  };
}

export const chromiumStoryRuns = partsOf(storyFiles, mostStoryFilesInOneChromium).map((files) => ({
  ...storyRunOf(
    [...files, "apps/storybook/tests/story-spec.test.ts"],
    ["stories (chromium)", "story spec"],
  ),
  ...judgingOnly(files),
}));

export const darkChromiumStoryRuns = partsOf(storyFiles, mostStoryFilesInOneChromium).map((files) =>
  storyRunOf(files, ["stories in*(chromium)"]),
);

export const everyStoryRuns = [
  ...chromiumStoryRuns,
  ...darkChromiumStoryRuns,
  ...firefoxStoryRuns,
  ...webkitStoryRuns,
] as const;
