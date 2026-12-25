import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createLogger, createServer, mergeConfig, type Plugin } from "vite-plus";
import { expect, test } from "vite-plus/test";
import { storiesProject } from "#/stories-project.ts";
import { storiesServer } from "#/tests/support/test-servers.ts";
import { repositoryRoot } from "../../../scripts/repository.ts";
import { storyFiles } from "../../../scripts/story-files.ts";
import { inTemporaryTree } from "../../../tests/support/temporary-tree.ts";

const scanTimeout = 120_000;

const libraryNames = globSync(join(repositoryRoot, "packages/*/package.json")).map((manifest) => {
  const { name }: { name: string } = JSON.parse(readFileSync(manifest, "utf8"));
  return name;
});

function librariesNotBuiltYet(cacheDir: string): Plugin {
  return {
    name: "libraries-not-built-yet",
    enforce: "pre",
    config: { order: "post", handler: () => ({ cacheDir }) },
    resolveId(source) {
      if (libraryNames.some((name) => source === name || source.startsWith(`${name}/`)))
        throw new Error(`${source} is not built yet`);
      return undefined;
    },
  };
}

test(
  "a stories server that starts before the libraries are built still finds the dependencies of every story file, so none is pre-bundled in the middle of the run",
  { tags: ["rule:stories-scan-without-build"], timeout: scanTimeout },
  async () => {
    await inTemporaryTree({}, async (cacheDir) => {
      const project = storiesProject(
        storiesServer,
        join(repositoryRoot, "apps/storybook/.storybook"),
      );
      const errors: string[] = [];
      const customLogger = createLogger("silent");
      customLogger.error = (message) => void errors.push(message);
      const server = await createServer(
        mergeConfig(project, {
          configFile: false,
          mode: "test",
          customLogger,
          plugins: [librariesNotBuiltYet(cacheDir)],
          server: { middlewareMode: true, ws: false },
          optimizeDeps: {
            entries: [
              ...storyFiles.map((file) => join(repositoryRoot, file)),
              ...[project.test?.setupFiles ?? []].flat(),
            ],
          },
        }),
      );
      try {
        const optimizer = server.environments.client.depsOptimizer;
        await optimizer?.scanProcessing;
        const found = Object.keys({
          ...optimizer?.metadata.optimized,
          ...optimizer?.metadata.discovered,
        });
        expect(errors).toEqual([]);
        expect(found).toEqual(
          expect.arrayContaining(["storybook/internal/core-events", "vite-plus/test/browser"]),
        );
      } finally {
        await server.close();
      }
    });
  },
);
