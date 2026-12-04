import { join } from "node:path";
import { web } from "@e2e-dev/web";
import { defineConfig } from "e2e";
import { staticStorybook } from "#/apps/storybook/tests/support/static-storybook-service.ts";
import { staticStorybookDirectory } from "#/apps/storybook/tests/support/test-servers.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { repositoryRoot } from "#/scripts/repository.ts";

const browsers = ["chromium", "firefox", "webkit"] as const;

type BrowserName = (typeof browsers)[number];

function browserNamed(engine: string): BrowserName {
  const browser = browsers.find((each) => each === engine);
  if (browser === undefined) {
    throw new Error(`e2e.storybook.config.ts: web() drives no browser named ${engine}.`);
  }
  return browser;
}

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
  workers: engines.length,
  services: { staticStorybook },
  targets: engines.map((engine: string) => ({
    name: engine,
    engine: web({ browser: browserNamed(engine) }),
    app: builtStorybook(engine),
  })),
});
