import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  installedVp,
  judgedComponents,
  keptStoryRecords,
  repositoryRoot,
} from "#/scripts/repository.ts";

const names = process.argv.slice(2);
const files = names.map((name) => `apps/storybook/src/${name}.stories.tsx`);
const missing = files.filter((file) => !existsSync(join(repositoryRoot, file)));
if (names.length === 0 || missing.length > 0) {
  process.stderr.write(
    `${missing.map((file) => `${file}: no such story file.\n`).join("")}usage: stories-of.ts <component>..., such as Grid GridCol\n`,
  );
  process.exit(2);
}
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
      [judgedComponents]: names.join(" "),
      [keptStoryRecords]: undefined,
    },
  },
);
process.exit(status ?? 1);
