import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { installedVp, judgedComponents, repositoryRoot } from "#/scripts/repository.ts";

const names = process.argv.slice(2);
const files = names.map((name) => `apps/storybook/src/${name}.stories.tsx`);
const missing = files.filter((file) => !existsSync(join(repositoryRoot, file)));
if (names.length === 0 || missing.length > 0) {
  process.stderr.write(
    `${missing.map((file) => `${file}: no such story file.\n`).join("")}usage: stories-of.ts <component>..., such as Grid GridCol\n`,
  );
  process.exit(2);
}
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
    env: { ...process.env, OSECHI_ENGINES: "chromium", [judgedComponents]: names.join(" ") },
  },
);
process.exit(status ?? 1);
