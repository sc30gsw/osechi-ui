import type { StoryIndexEntry } from "storybook/internal/types";
import { beforeAll, describe, expect, inject, type ProvidedContext, test } from "vite-plus/test";
import { enginesToVerify } from "../../../scripts/browser-engines.mjs";
import { storyFiles } from "../../../scripts/story-files.ts";
import {
  isRunByTheProject,
  refuseARunWithoutTheStoriesProjects,
  type StoriesRun,
  storiesProjectIn,
  storyFileOf,
  storyIndex,
} from "#/tests/support/stories.ts";
import { storiesServers } from "#/tests/support/test-servers.ts";

const run: StoriesRun = {
  listing: inject("testFilesOfEachProject"),
  runTestNamePattern: inject("runTestNamePattern"),
  settings: inject("runSettingsOfEachProject"),
  engines: enginesToVerify(),
};
const indexTimeout = 60_000;
let stories: StoryIndexEntry[] = [];

beforeAll(async () => {
  refuseARunWithoutTheStoriesProjects(run);
  stories = await storyIndex();
}, indexTimeout);

test(
  "the story files the check skills run, which scripts/story-files.ts reads from Storybook's main config and the files git tracks, are the files of every story Storybook indexes",
  { tags: ["rule:check-skills-run-every-story"] },
  () => {
    const indexed = [...new Set(stories.map(storyFileOf))].sort();

    const untracked = indexed.filter((file) => !storyFiles.includes(file));
    const indexedNowhere = storyFiles.filter((file) => !indexed.includes(file));

    expect(indexed.length).toBeGreaterThan(0);
    expect(storyFiles, "storyFiles lists each file once, in order").toEqual(
      [...new Set(storyFiles)].sort(),
    );
    expect
      .soft(
        untracked,
        "Storybook indexes these story files and git does not track them: git add them so the check skills run them",
      )
      .toEqual([]);
    expect
      .soft(
        indexedNowhere,
        "git tracks these story files and Storybook indexes no story in them: git rm a story file deleted from disk",
      )
      .toEqual([]);
  },
);

test(
  "the stories projects are one for the light scheme and one for the dark",
  { tags: ["rule:engine-there-stories-project"] },
  () => {
    expect(storiesServers.map(({ colorScheme }) => colorScheme).sort()).toEqual(["dark", "light"]);
  },
);

describe.each(
  run.engines.flatMap((engine) =>
    storiesServers.map((server) => ({ engine, server, label: `${engine}, ${server.colorScheme}` })),
  ),
)("in $label", ({ engine, server }) => {
  const project = storiesProjectIn(engine, server);

  test(
    "the stories project of vp run verify lists every file of a story Storybook indexes, and no other",
    { tags: ["rule:engine-there-stories-project"] },
    () => {
      const indexed = [...new Set(stories.map(storyFileOf))].sort();

      expect(indexed.length).toBeGreaterThan(0);
      expect([...(run.listing[project] ?? [])].sort()).toEqual(indexed);
    },
  );

  test(
    "the stories project provides the colour scheme it runs every story in",
    { tags: ["rule:engine-there-stories-project"] },
    () => {
      const provided: Partial<ProvidedContext> = run.settings[project]?.provided ?? {};

      expect(provided.storyColorScheme).toBe(server.colorScheme);
    },
  );

  test(
    "the stories project runs every story Storybook indexes: no tag of the test plugin leaves one out, and the project narrows test names no further than the run",
    { tags: ["rule:engine-there-stories-project"] },
    () => {
      const settings = run.settings[project];
      if (settings === undefined) throw new Error(`${project}: the run gives no settings for it.`);

      expect(settings.testNamePattern).toBe(run.runTestNamePattern);
      expect(
        stories.filter((story) => !isRunByTheProject(story, settings, project)).map(({ id }) => id),
      ).toEqual([]);
    },
  );
});
