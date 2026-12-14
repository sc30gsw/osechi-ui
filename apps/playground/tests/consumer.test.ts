import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, inject, test } from "vite-plus/test";
import { LIBRARY_CASCADE_LAYER } from "../../../packages/core/build-pipeline.mjs";
import { builtRootPart, builtStableClass } from "../../../packages/core/tests/built-library";
import { appDirectory } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

describe("a consumer with no StyleX build setup", () => {
  test("depends on no StyleX build plugin", () => {
    const manifest = JSON.parse(readFileSync(join(appDirectory, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const stylexPackages = Object.keys({
      ...manifest.dependencies,
      ...manifest.devDependencies,
    }).filter((name) => name.startsWith("@stylexjs/"));

    expect(stylexPackages).toEqual([]);
  });

  test("gets server-rendered markup whose parts carry their stable classes, and a closed dialog", async () => {
    const html = await (await fetch(url)).text();

    expect(html).toMatch(
      new RegExp(`<button[^>]*class="[^"]*${builtStableClass("AccordionControl", builtRootPart)}`),
    );
    expect(html).toMatch(
      new RegExp(`<div[^>]*class="[^"]*${builtStableClass("AccordionPanel", "content")}`),
    );
    expect(html).toMatch(
      new RegExp(
        `<div(?=[^>]*\\sdata-closed)(?=[^>]*\\shidden)[^>]*class="[^"]*${builtStableClass("Modal", builtRootPart)}`,
      ),
    );
  });

  test(
    "gets its own stylesheet before the library layer in the bundle",
    { tags: ["rule:consumer-needs-stylex-build"] },
    () => {
      const assets = join(appDirectory, "dist/client/assets");
      const bundle = readdirSync(assets)
        .filter((file) => file.endsWith(".css"))
        .map((file) => readFileSync(join(assets, file), "utf8"))
        .join("\n");
      const consumerRule = bundle.indexOf(".danger");
      const libraryLayer = bundle.indexOf(`@layer ${LIBRARY_CASCADE_LAYER}`);

      expect(consumerRule).toBeGreaterThanOrEqual(0);
      expect(libraryLayer).toBeGreaterThan(consumerRule);
    },
  );
});
