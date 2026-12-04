import { globSync } from "node:fs";
import { join } from "node:path";
import { web } from "@e2e-dev/web";
import { defineConfig } from "e2e";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { developmentDiagnostics } from "#/tests/support/development-diagnostics-service.ts";

const browsers = ["chromium", "firefox", "webkit"] as const;

type BrowserName = (typeof browsers)[number];

function browserNamed(engine: string): BrowserName {
  const browser = browsers.find((each) => each === engine);
  if (browser === undefined) {
    throw new Error(`e2e.dev.config.ts: web() drives no browser named ${engine}.`);
  }
  return browser;
}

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
        "--host",
        "127.0.0.1",
        "--port",
        "{port}",
        "--strictPort",
      ],
      cwd: "apps/playground",
      env: {
        NODE_ENV: "development",
        SOLIX_SERVER_IGNORE_STDIN: "1",
        SOLIX_SERVER_LOG_BASE: join(repositoryRoot, ".e2e/logs/dev-server-{port}"),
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
  workers: engines.length * fileCount,
  services: { developmentDiagnostics },
  targets: engines.map((engine: string) => ({
    name: engine,
    engine: web({ browser: browserNamed(engine) }),
    app: developmentPlayground(engine),
  })),
});
