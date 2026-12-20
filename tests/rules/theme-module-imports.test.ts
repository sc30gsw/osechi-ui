import { globSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { importsOf, parseAll } from "#/scripts/syntax.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const themeModule = "#/src/create-theme.ts";

function loadsThemeAtRunTime(files: readonly string[]): string[] {
  const sources = parseAll(files.map((file) => join(repositoryRoot, file)));
  return files.filter((_, index) =>
    importsOf(sources[index]).some(
      ({ specifier, typeOnly }) => specifier === themeModule && !typeOnly,
    ),
  );
}

test(
  "no source file of the core library but the provider imports the theme module at run time",
  { tags: ["rule:theme-module-loaded-by-provider-only"] },
  () => {
    const files = globSync("packages/core/src/**/*.{ts,tsx}", { cwd: repositoryRoot });
    expect(loadsThemeAtRunTime(files)).toEqual(["packages/core/src/osechi-provider.tsx"]);
  },
);
