import type { WebEngine } from "@e2e-dev/web";
import type { E2EConfig } from "e2e";
import { affectedSectionTests } from "#/scripts/affected-e2e.ts";
import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { playgroundEngines } from "#/apps/playground/e2e-engines.ts";

function servedPlayground(engine: string) {
  return {
    url: "http://127.0.0.1:0",
    readyUrl: "http://127.0.0.1:{port}/?section=SpaceSection",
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
  filters: [
    affectedSectionTests({ app: "apps/playground", sections: "apps/playground/src/sections" }),
  ],
  targets: enginesToVerify().map((engine: string) => ({
    name: engine,
    engine: playgroundEngines[engine] as WebEngine,
    app: servedPlayground(engine),
  })),
} satisfies E2EConfig;
