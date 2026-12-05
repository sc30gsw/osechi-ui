import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { defineService } from "e2e";
import type { StoryIndexEntry } from "storybook/internal/types";
import { runVp } from "#/tests/support/child-runs.ts";
import { closed, listening } from "#/tests/support/listening.ts";
import { staticStorybookDirectory } from "#/tests/support/test-servers.ts";

const staticBuildScript = "build-storybook";
const buildTimeout = 300_000;
const storybookDirectory = join(import.meta.dirname, "../..");

function builtEntries(type: string): StoryIndexEntry[] {
  const indexFile = join(staticStorybookDirectory, "index.json");
  if (!existsSync(indexFile)) return [];
  const index = JSON.parse(readFileSync(indexFile, "utf8")) as {
    entries: Record<string, StoryIndexEntry>;
  };
  return Object.values(index.entries).filter((entry) => entry.type === type);
}

export const staticStorybook = defineService({
  startupTimeout: buildTimeout + 30_000,
  async *start() {
    const telemetry = createServer((_request, response) => {
      response.end();
    });
    const telemetryUrl = `${await listening(telemetry)}event-log`;
    const build = await runVp(
      storybookDirectory,
      ["run", staticBuildScript],
      { STORYBOOK_TELEMETRY_URL: telemetryUrl },
      buildTimeout,
    );

    if (build.exitCode !== 0) {
      throw new Error(`the static Storybook build failed
${build.output}`);
    }

    yield {
      stories: builtEntries("story"),
      docs: builtEntries("docs"),
    };

    await closed(telemetry);
  },
});
