import { globSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "e2e";
import { affectedTests } from "#/scripts/affected-e2e.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { webEngine } from "#/tests/support/e2e-browser.ts";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { developmentDiagnostics } from "#/tests/support/development-diagnostics-service.ts";

function developmentPlayground(engine: string) {
  return {
    url: "http://127.0.0.1:0",
    readyUrl: "http://127.0.0.1:{port}/@vite/client",
    command: {
      executable: process.execPath,
      args: [
        join(repositoryRoot, "tests/support/server-supervisor.ts"),
        installedVp,
        "dev",
        "--force",
        "--bypass-lock",
        "--host",
        "127.0.0.1",
        "--port",
        "{port}",
        "--strictPort",
      ],
      cwd: "apps/playground",
      env: {
        NODE_ENV: "development",
        OSECHI_SERVER_IGNORE_STDIN: "1",
        OSECHI_SERVER_LOG_BASE: join(repositoryRoot, ".e2e/logs/dev-server-{port}"),
      },
      log: `.e2e/logs/playground-dev-${engine}.log`,
    },
  };
}

const engines = enginesToVerify();
const tests = "apps/playground/tests/dev/**/*.e2e.ts";
const fileCount = globSync(tests, { cwd: repositoryRoot }).length;

export default defineConfig({
  tests,
  retries: 0,
  filters: [affectedTests({ apps: ["apps/playground"] })],
  workers: engines.length * fileCount,
  services: { developmentDiagnostics },
  targets: engines.map((engine: string) => ({
    name: engine,
    engine: webEngine(engine, "e2e.dev.config.ts"),
    app: developmentPlayground(engine),
  })),
});
