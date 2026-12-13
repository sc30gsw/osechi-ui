import { globSync } from "node:fs";
import { defineConfig } from "e2e";
import { stylexConsumerBuild } from "#/apps/stylex-consumer/tests/support/stylex-consumer-service.ts";
import { affectedTests } from "#/scripts/affected-e2e.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { webEngine } from "#/tests/support/e2e-browser.ts";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";

function servedStylexConsumer(engine: string) {
  return {
    url: "http://127.0.0.1:0",
    command: {
      executable: installedVp,
      args: ["preview", "--bypass-lock", "--host", "127.0.0.1", "--port", "{port}", "--strictPort"],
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
  filters: [affectedTests({ apps: ["apps/stylex-consumer"] })],
  workers: engines.length * fileCount,
  services: { stylexConsumerBuild },
  targets: engines.map((engine: string) => ({
    name: engine,
    engine: webEngine(engine, "e2e.stylex.config.ts"),
    app: servedStylexConsumer(engine),
  })),
});
