import { defineConfig } from "vite-plus";
import solid from "@solidjs/vite-plugin";
import { readyWhenRendered } from "#/ready-when-rendered.ts";
import { allowedRuntimeDependencyNames } from "../../scripts/runtime-dependencies.ts";
import { builtFromItsSources, librariesConsumedBy } from "../../scripts/source-digest.ts";

const dependenciesOfTheLinkedLibrariesViteMustNotPreBundle = allowedRuntimeDependencyNames();

export default defineConfig({
  plugins: [
    builtFromItsSources(librariesConsumedBy(import.meta.dirname)),
    readyWhenRendered(),
    solid({
      start: { nodeServer: true, middleware: "src/middleware.ts" },
      ssr: true,
      performanceTracks: false,
    }),
  ],
  optimizeDeps: { exclude: dependenciesOfTheLinkedLibrariesViteMustNotPreBundle },
  server: { forwardConsole: false },
});
