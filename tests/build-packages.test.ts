import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, onTestFinished, test } from "vite-plus/test";
import { prepareCachedBuild } from "#/scripts/cached-build.ts";

function checkoutWith(files: Readonly<Record<string, string>>): string {
  const root = mkdtempSync(join(tmpdir(), "osechi-cached-build-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(join(root, file, ".."), { recursive: true });
    writeFileSync(join(root, file), text);
  }
  return root;
}

const built = JSON.stringify({ scripts: { build: "node build.mjs" } });

test(
  "a cached build starts from no build output, because a restore keeps a file that an earlier build left in dist",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const root = checkoutWith({
      "packages/core/package.json": built,
      "packages/core/src/index.ts": "",
      "packages/core/dist/removed-part.js": "",
      "apps/playground/package.json": built,
      "apps/playground/dist/server.js": "",
      "apps/storybook/package.json": JSON.stringify({ scripts: {} }),
      "apps/storybook/dist/index.html": "",
    });

    prepareCachedBuild(root, {});
    expect(existsSync(join(root, "packages/core/dist"))).toBe(false);
    expect(existsSync(join(root, "apps/playground/dist"))).toBe(false);
    expect(existsSync(join(root, "packages/core/src/index.ts"))).toBe(true);
    expect(existsSync(join(root, "apps/storybook/dist/index.html"))).toBe(true);
  },
);

test(
  "a cached build never sees NODE_OPTIONS, which the cache passes on but leaves out of its key",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const root = checkoutWith({ "packages/core/package.json": built });

    expect(
      prepareCachedBuild(root, { NODE_OPTIONS: "--conditions=development", PATH: "/bin" }),
    ).toEqual({ NODE_ENV: "production", PATH: "/bin" });
  },
);
