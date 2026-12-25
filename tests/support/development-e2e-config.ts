import { join } from "node:path";
import { defineConfig } from "e2e";
import { affectedSectionTests } from "#/scripts/affected-e2e.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { playgroundEngines } from "#/apps/playground/e2e-engines.ts";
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

export function developmentE2eConfig(tests: string | string[]) {
  return defineConfig({
    tests,
    retries: 0,
    filters: [
      affectedSectionTests({ app: "apps/playground", sections: "apps/playground/src/sections" }),
    ],
    workers: engines.length,
    services: { developmentDiagnostics },
    targets: engines.map((engine: string) => ({
      name: engine,
      engine: { ...playgroundEngines[engine], workers: 1 },
      app: developmentPlayground(engine),
    })),
  });
}
