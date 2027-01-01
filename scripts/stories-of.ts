import { spawnSync } from "node:child_process";
import { globSync } from "node:fs";
import { basename } from "node:path";
import {
  environmentJudging,
  installedVp,
  keptStoryRecords,
  repositoryRoot,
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
  `Judging only the props that the stories of ${names.join(", ")} hold. The props that every component shares are held by CommonProps. vp run stories-loop judges every component.\n`,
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
      ...environmentJudging({ playedStories: files, unreachedComponents: others }),
      [keptStoryRecords]: undefined,
    },
  },
);
process.exit(status ?? 1);
