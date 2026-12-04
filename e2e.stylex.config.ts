import { globSync } from "node:fs";
import { web } from "@e2e-dev/web";
import { defineConfig } from "e2e";
import { stylexConsumerBuild } from "#/apps/stylex-consumer/tests/support/stylex-consumer-service.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";

const browsers = ["chromium", "firefox", "webkit"] as const;

type BrowserName = (typeof browsers)[number];

function browserNamed(engine: string): BrowserName {
  const browser = browsers.find((each) => each === engine);
  if (browser === undefined) {
    throw new Error(`e2e.stylex.config.ts: web() drives no browser named ${engine}.`);
  }
  return browser;
}

function servedStylexConsumer(engine: string) {
  return {
    url: "http://127.0.0.1:0",
    command: {
      executable: installedVp,
      args: ["preview", "--host", "127.0.0.1", "--port", "{port}", "--strictPort"],
      cwd: "apps/stylex-consumer",
      log: `.e2e/logs/stylex-consumer-${engine}.log`,
    },
  };
}

const engines = enginesToVerify();
const tests = "apps/stylex-consumer/tests/**/*.e2e.ts";
const fileCount = globSync(tests, { cwd: repositoryRoot }).length;

export default defineConfig({
  tests,
  retries: 0,
  workers: engines.length * fileCount,
  services: { stylexConsumerBuild },
  targets: engines.map((engine: string) => ({
    name: engine,
    engine: web({ browser: browserNamed(engine) }),
    app: servedStylexConsumer(engine),
  })),
});
