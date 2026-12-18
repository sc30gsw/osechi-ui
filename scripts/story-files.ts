import { globSync } from "node:fs";
import { join, relative } from "node:path";
import storybook from "#/apps/storybook/.storybook/main.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const configDirectory = join(repositoryRoot, "apps/storybook/.storybook");

function patternOf(entry: unknown): string {
  if (typeof entry !== "string") {
    throw new Error(
      "apps/storybook/.storybook/main.ts: write each entry of stories as a glob string, the one form storyFiles reads.",
    );
  }
  return entry;
}

/** The story files Storybook indexes: every file the `stories` globs of its main config match from its config directory, from the repository root, in name order. */
export const storyFiles: readonly string[] = (storybook.stories as readonly unknown[])
  .flatMap((entry) => globSync(patternOf(entry), { cwd: configDirectory }))
  .map((file) => relative(repositoryRoot, join(configDirectory, file)))
  .sort();
