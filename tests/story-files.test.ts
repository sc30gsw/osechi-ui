import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { importChecks } from "#/scripts/skill-checks.ts";
import {
  chromiumStoryRuns,
  darkChromiumStoryRuns,
  everyStoryRuns,
  firefoxStoryRuns,
  mostStoryFilesInOneChromium,
  mostStoryFilesInOneFirefox,
  mostStoryFilesInOneWebkit,
  partsOf,
  storyFiles,
  storyFilesOf,
  storyNameOf,
  trackedFilesIn,
  webkitStoryRuns,
} from "#/scripts/story-files.ts";
import { repositoryRoot, storiesOfTheSharedProps } from "#/scripts/repository.ts";
import { checkSkillNames } from "#/scripts/verification-skills.ts";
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

test.each([
  {
    engine: "Chromium",
    runs: chromiumStoryRuns.map(({ playedStories }) => ({ files: playedStories })),
    most: mostStoryFilesInOneChromium,
  },
  {
    engine: "Chromium in the dark scheme",
    runs: darkChromiumStoryRuns,
    most: mostStoryFilesInOneChromium,
  },
  { engine: "WebKit", runs: webkitStoryRuns, most: mostStoryFilesInOneWebkit },
  { engine: "Firefox", runs: firefoxStoryRuns, most: mostStoryFilesInOneFirefox },
])(
  "the check skills run each story file in $engine once, and no part holds more files than one run of it takes",
  { tags: ["rule:check-skills-run-every-story"] },
  ({ runs, most }) => {
    const parts = runs.map(({ files }) => files);
    expect(parts.flat().sort()).toEqual(storyFiles);
    expect(Math.max(...parts.map(({ length }) => length))).toBeLessThanOrEqual(most);
  },
);

test(
  "each run of the light stories in Chromium plays the files it judges, and each component and the props that all share are judged in one run",
  { tags: ["rule:check-skills-run-every-story"] },
  () => {
    const judged = chromiumStoryRuns.map(({ files, playedStories, unreachedComponents }) => {
      expect(files).toEqual([...playedStories, "apps/storybook/tests/story-spec.test.ts"]);
      return storyFiles.map(storyNameOf).filter((name) => !unreachedComponents.includes(name));
    });

    expect(judged.flat().sort()).toEqual(storyFiles.map(storyNameOf).sort());
    expect(storyFiles).toContain(storiesOfTheSharedProps);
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

test(
  "the daily run gets one WebKit machine for each part of the story files, from the script that its workflow runs",
  { tags: ["rule:check-skills-run-every-story"] },
  () => {
    const { stdout } = spawnSync(process.execPath, ["scripts/webkit-story-shards.ts"], {
      cwd: repositoryRoot,
      encoding: "utf8",
    });
    const shards: string[] = JSON.parse(stdout.replace(/^shards=/, ""));

    expect(shards).toHaveLength(Math.ceil(storyFiles.length / mostStoryFilesInOneWebkit));
    expect(shards[0]).toBe(`1/${shards.length}`);
    expect(shards.at(-1)).toBe(`${shards.length}/${shards.length}`);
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

test(
  "no break of a skill runs more story files than one browser takes, so its time does not grow with the stories",
  { tags: ["rule:check-skills-run-every-story"] },
  async () => {
    const tooWide = [];
    for (const skill of checkSkillNames(repositoryRoot)) {
      const { breaks } = await importChecks(repositoryRoot, skill);
      for (const { name, steps } of breaks) {
        const opened = steps.flatMap(({ run }) => ("files" in run ? run.files : []));
        const stories = storyFiles.filter((file) => opened.includes(file)).length;
        if (stories > mostStoryFilesInOneWebkit) {
          tooWide.push(
            `${skill}, "${name}": it runs ${stories} story files. Name only the files that hold the stories it breaks.`,
          );
        }
      }
    }
    expect(tooWide).toEqual([]);
  },
);
