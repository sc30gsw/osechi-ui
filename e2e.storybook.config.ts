import { join } from "node:path";
import { defineConfig } from "e2e";
import { affectedTests } from "#/scripts/affected-e2e.ts";
import { staticStorybook } from "#/apps/storybook/tests/support/static-storybook-service.ts";
import { staticStorybookDirectory } from "#/apps/storybook/tests/support/test-servers.ts";
import { engineNames, enginesToVerify } from "#/scripts/browser-engines.mjs";
import { webEngine } from "#/tests/support/e2e-browser.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

function builtStorybook(engine: string) {
  return {
    url: "http://127.0.0.1:0",
    command: {
      executable: process.execPath,
      args: [
        join(repositoryRoot, "apps/storybook/tests/support/static-file-server.ts"),
        staticStorybookDirectory,
        "{port}",
      ],
      log: `.e2e/logs/storybook-${engine}.log`,
    },
  };
}

const engines = enginesToVerify();

export default defineConfig({
  tests: "apps/storybook/tests/**/*.e2e.ts",
  retries: 0,
  filters: [affectedTests({ apps: ["apps/storybook"] })],
  workers: engineNames.length,
  services: { staticStorybook },
  targets: engines.map((engine: string) => ({
    name: engine,
    engine: webEngine(engine, "e2e.storybook.config.ts"),
    app: builtStorybook(engine),
  })),
});
