import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  everyStoryRuns,
  mostStoryFilesInOneWebkit,
  partsOf,
  storyFiles,
  storyFilesOf,
  trackedFilesIn,
  webkitStoryRuns,
} from "#/scripts/story-files.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const story = "export default {};\n";

test(
  "a story file counts once it is staged, and an untracked one does not",
  { tags: ["rule:check-skills-run-every-story"] },
  async () => {
    const files = await inTemporaryTree(
      { "src/Staged.stories.tsx": story, "src/Untracked.stories.tsx": story },
      (root) => {
        gitInScratchRepository(root, ["init", "--quiet"]);
        gitInScratchRepository(root, ["add", "src/Staged.stories.tsx"]);
        return storyFilesOf(["src/**/*.stories.tsx"], trackedFilesIn(root));
      },
    );

    expect(files).toEqual(["src/Staged.stories.tsx"]);
  },
);

test.each(["src/**/*.stories.@(ts|tsx)", "src/**/*.stories.{ts,tsx}"])(
  "%s, a form Storybook reads, takes each .ts and .tsx story at any depth and no other file",
  { tags: ["rule:check-skills-run-every-story"] },
  async (pattern) => {
    const files = await inTemporaryTree(
      {
        "src/Nested/Deep.stories.tsx": story,
        "src/Plain.stories.ts": story,
        "src/Button.tsx": story,
        "src/Script.stories.js": story,
        "other/Outside.stories.tsx": story,
      },
      (root) => {
        gitInScratchRepository(root, ["init", "--quiet"]);
        gitInScratchRepository(root, ["add", "."]);
        return storyFilesOf([pattern], trackedFilesIn(root));
      },
    );

    expect(files).toEqual(["src/Nested/Deep.stories.tsx", "src/Plain.stories.ts"]);
  },
);

test(
  "a story file in a merge conflict, which git lists once per stage, counts once",
  { tags: ["rule:check-skills-run-every-story"] },
  async () => {
    const files = await inTemporaryTree({ "src/Both.stories.tsx": story }, (root) => {
      const git = (...args: string[]) => gitInScratchRepository(root, args);
      const edit = (text: string) => writeFileSync(join(root, "src/Both.stories.tsx"), text);
      git("init", "--quiet", "--initial-branch=main");
      git("add", ".");
      git("commit", "--quiet", "--message=base");
      git("switch", "--quiet", "--create", "other");
      edit("export default { title: 'other' };\n");
      git("commit", "--quiet", "--all", "--message=other");
      git("switch", "--quiet", "main");
      edit("export default { title: 'main' };\n");
      git("commit", "--quiet", "--all", "--message=main");
      gitInScratchRepository(root, ["merge", "--quiet", "other"], 1);
      return storyFilesOf(["src/*.stories.tsx"], trackedFilesIn(root));
    });

    expect(files).toEqual(["src/Both.stories.tsx"]);
  },
);

test(
  "the check skills run each story file in WebKit once, and no part holds more files than one WebKit takes",
  { tags: ["rule:check-skills-run-every-story"] },
  () => {
    const runs = webkitStoryRuns.map(({ files }) => files);
    expect(runs.flat().sort()).toEqual(storyFiles);
    expect(Math.max(...runs.map(({ length }) => length))).toBeLessThanOrEqual(
      mostStoryFilesInOneWebkit,
    );
  },
);

test(
  "one story file more than a browser takes makes one more part, of about the same size",
  { tags: ["rule:check-skills-run-every-story"] },
  () => {
    expect(partsOf(["a", "b", "c", "d"], 2)).toEqual([
      ["a", "c"],
      ["b", "d"],
    ]);
    expect(partsOf(["a", "b", "c", "d", "e"], 2)).toEqual([["a", "d"], ["b", "e"], ["c"]]);
    expect(partsOf([], 2)).toEqual([]);
  },
);

test.each(["stories (chromium)", "stories in*(chromium)", "stories*(firefox)", "stories*(webkit)"])(
  "the runs that the story skills share open every story file in %s",
  { tags: ["rule:check-skills-run-every-story"] },
  (project) => {
    const opened = everyStoryRuns
      .filter(({ projects }) => projects.includes(project))
      .flatMap(({ files }) => files);

    expect(storyFiles.filter((file) => !opened.includes(file))).toEqual([]);
  },
);
