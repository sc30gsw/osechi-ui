import type { WebEngine } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";
import { affectedTests } from "#/scripts/affected-e2e.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { playgroundEngines } from "#/apps/playground/e2e-engines.ts";

function servedPlayground(engine: string) {
  return {
    url: "http://127.0.0.1:0",
    command: {
      executable: process.execPath,
      args: ["dist/server/node.js"],
      cwd: "apps/playground",
      env: { PORT: "{port}", HOST: "127.0.0.1" },
      log: `.e2e/logs/playground-${engine}.log`,
    },
  };
}

export default {
  tests: "apps/playground/tests/*.e2e.ts",
  retries: 0,
  filters: [affectedTests({ apps: ["apps/playground"] })],
  targets: enginesToVerify().map((engine: string) => ({
    name: engine,
    engine: playgroundEngines[engine] as WebEngine,
    app: servedPlayground(engine),
  })),
} satisfies E2EConfig;
