import { spawnSync } from "node:child_process";
import { existsSync, globSync } from "node:fs";
import { basename, join } from "node:path";
import {
  installedVp,
  keptStoryRecords,
  onlyTheStories,
  playedStoriesVariable,
  repositoryRoot,
  unreachedComponentsVariable,
} from "#/scripts/repository.ts";

const names = process.argv.slice(2);
const suffix = ".stories.tsx";
const files = names.map((name) => `apps/storybook/src/${name}${suffix}`);
const missing = files.filter((file) => !existsSync(join(repositoryRoot, file)));
if (names.length === 0 || missing.length > 0) {
  process.stderr.write(
    `${missing.map((file) => `${file}: no such story file.\n`).join("")}usage: stories-of.ts <component>..., such as Grid GridCol\n`,
  );
  process.exit(2);
}
const others = globSync(`apps/storybook/src/*${suffix}`, { cwd: repositoryRoot })
  .map((file) => basename(file, suffix))
  .filter((name) => !names.includes(name));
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
