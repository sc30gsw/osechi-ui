import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { judgedComponents, repositoryRoot, rootManifest } from "#/scripts/repository.ts";
import { cleanEnvironment } from "#/scripts/worktree-run.ts";

test("stories-of refuses a component without a story file and names the file it looked for", () => {
  const { status, stderr } = spawnSync(process.execPath, ["scripts/stories-of.ts", "Nope"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  expect(status).toBe(2);
  expect(stderr).toContain("apps/storybook/src/Nope.stories.tsx: no such story file.");
});

test("a checked run never takes over the components that stories-of narrows the story spec to", () => {
  const before = process.env[judgedComponents];
  process.env[judgedComponents] = "Tabs";
  try {
    expect(cleanEnvironment()).not.toHaveProperty(judgedComponents);
  } finally {
    if (before === undefined) delete process.env[judgedComponents];
    else process.env[judgedComponents] = before;
  }
});

test("stories-loop runs the stories and story spec projects and story-spec.test.ts names the default-value arg fix", () => {
  expect(rootManifest().scripts?.["stories-loop"]).toBe(
    'vp test run --project "stories*" --project "story spec" apps/storybook/src apps/storybook/tests/story-spec.test.ts',
  );
  expect(
    readFileSync(join(repositoryRoot, "apps/storybook/tests/story-spec.test.ts"), "utf8"),
  ).toContain("give the default value as an arg in the story whose play checks it");
});
