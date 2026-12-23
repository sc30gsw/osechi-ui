import { globSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import { componentPackages } from "../../../scripts/libraries.ts";
import { importsOf, parseText } from "../../../scripts/syntax.ts";

const packageRoot = join(import.meta.dirname, "..");
const sources = ["src/**/*.{ts,tsx}", "scenes/**/*.{ts,tsx}"];
const allowed = [...componentPackages.map(({ name }) => name), "solid-js", "@solidjs/web"];
const ownFile = /^#\//;

test(
  "the configurator and its scenes import only the component libraries, Solid and their own modules, never Storybook, so a page without Storybook mounts them",
  { tags: ["rule:component-exports-configurator"] },
  () => {
    const files = sources.flatMap((pattern) => globSync(pattern, { cwd: packageRoot }));
    const imported = files.flatMap((file) =>
      importsOf(parseText(readFileSync(join(packageRoot, file), "utf8"), ".tsx"))
        .filter(({ specifier }) => !ownFile.test(specifier) && !allowed.includes(specifier))
        .map(
          ({ specifier }) =>
            `${relative(packageRoot, join(packageRoot, file))} imports ${specifier}`,
        ),
    );

    expect(files.length).toBeGreaterThan(0);
    expect(imported).toEqual([]);
  },
);
