import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import solid from "@solidjs/vite-plugin";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { defineConfig } from "vite-plus";
import { browserInEveryEngine } from "../../scripts/browser-instances.ts";
import { allowedRuntimeDependencyNames } from "../../scripts/runtime-dependencies.ts";
import "#/story-color-scheme.ts";
import type { StoriesServer } from "#/tests/support/test-servers.ts";
import { instrumentedLibrary } from "#/instrumented-library.ts";
import { recordStory } from "#/story-records-command.ts";
import { anyFreePort } from "../../tests/support/server-process.ts";

const schemeOfEachStory = join(import.meta.dirname, "story-color-scheme.setup.ts");
const focusRingShown = join(import.meta.dirname, "focus-ring-shown.setup.ts");
const framesDrawn = join(import.meta.dirname, "frames-drawn.setup.ts");
const recordOfEachStory = join(import.meta.dirname, "story-records.setup.ts");

const storyTimeout = 30_000;
const engineThatKeepsItsPage = "firefox";

function librariesNotBuiltAtStart(): string[] {
  const manifests = globSync(join(import.meta.dirname, "../../packages/*/package.json"));
  return manifests.map((manifest) => {
    const { name }: { name: string } = JSON.parse(readFileSync(manifest, "utf8"));
    return name;
  });
}

export function storiesProject({ project, colorScheme }: StoriesServer, configDir: string) {
  return defineConfig({
    root: dirname(configDir),
    plugins: [solid(), storybookTest({ configDir }), instrumentedLibrary()],
    optimizeDeps: {
      exclude: [...allowedRuntimeDependencyNames(), ...librariesNotBuiltAtStart()],
    },
    test: {
      name: project,
      provide: { storyColorScheme: colorScheme },
      setupFiles: [framesDrawn, focusRingShown, schemeOfEachStory, recordOfEachStory],
      testTimeout: storyTimeout,
      hookTimeout: storyTimeout,
      api: { port: anyFreePort, strictPort: true },
      browser: Object.assign(
        browserInEveryEngine((engine) => ({ isolate: engine !== engineThatKeepsItsPage })),
        { commands: { recordStory } },
      ),
    },
  });
}
