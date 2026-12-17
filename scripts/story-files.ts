import { globSync } from "node:fs";
import { repositoryRoot } from "#/scripts/repository-root.ts";

export const storyFilesPattern = "apps/storybook/src/*.stories.tsx";

export function storyFilesExcluding(
  all: readonly string[],
  exclude: readonly string[] = [],
): string[] {
  const known = new Set(all);
  const stale = exclude.filter((path) => !known.has(path));
  if (stale.length > 0) {
    throw new Error(`Excluded story files do not exist: ${stale.join(", ")}.`);
  }
  const excluded = new Set(exclude);
  return [...all].filter((path) => !excluded.has(path)).sort();
}

export function trackedStoryFiles(exclude: readonly string[] = []): string[] {
  return storyFilesExcluding(globSync(storyFilesPattern, { cwd: repositoryRoot }).sort(), exclude);
}
