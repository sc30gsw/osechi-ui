import { spawnSync } from "node:child_process";
import { globSync } from "node:fs";
import { basename } from "node:path";
import {
  installedVp,
  keptStoryRecords,
  onlyTheStories,
  playedStoriesVariable,
  repositoryRoot,
  unreachedComponentsVariable,
} from "#/scripts/repository.ts";

const suffix = ".stories.tsx";
const fileOf = (name: string) => `apps/storybook/src/${name}${suffix}`;
const known = globSync(fileOf("*"), { cwd: repositoryRoot }).map((file) => basename(file, suffix));
const names = process.argv.slice(2);
const missing = names.filter((name) => !known.includes(name));
if (names.length === 0 || missing.length > 0) {
  process.stderr.write(
    `${missing.map((name) => `${fileOf(name)}: no such story file.\n`).join("")}usage: stories-of.ts <component>..., such as Grid GridCol\n`,
  );
  process.exit(2);
}
const files = names.map(fileOf);
const others = known.filter((name) => !names.includes(name));
process.stdout.write(
  `Judging the own props of ${names.join(", ")} only. vp run stories-loop judges every component and the props they share.\n`,
);
const { status } = spawnSync(
  installedVp,
  [
    "test",
    "run",
    "--project",
    "stories (chromium)",
    "--project",
    "story spec",
    ...files,
    "apps/storybook/tests/story-spec.test.ts",
  ],
  {
    cwd: repositoryRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      OSECHI_ENGINES: "chromium",
      [playedStoriesVariable]: onlyTheStories(files),
      [unreachedComponentsVariable]: others.join(" "),
      [keptStoryRecords]: undefined,
    },
  },
);
process.exit(status ?? 1);
