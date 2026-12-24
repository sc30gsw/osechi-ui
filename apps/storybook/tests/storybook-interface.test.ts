import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { StoryIndexEntry } from "storybook/internal/types";
import { beforeAll, expect, test } from "vite-plus/test";
import { libraryComponentProps } from "../../../scripts/component-props.ts";
import { storybookAppManifest } from "../../../scripts/release-sources.ts";
import { manifestAt } from "../../../scripts/repository.ts";
import { analyseTheLibraryFirst } from "../../../tests/support/every-component.ts";
import { childRunMargin, runVp } from "#/tests/support/child-runs.ts";
import { collectTelemetry, telemetryUrlVariable } from "#/tests/support/telemetry-collector.ts";
import { staticStorybookDirectory } from "#/tests/support/test-servers.ts";

const staticBuildScript = "build-storybook";
const scriptsRunUnderTheCollector = [staticBuildScript];
const buildTimeout = 300_000;
const docsEntry = "docs";
let docs: StoryIndexEntry[] = [];

const telemetry = collectTelemetry();
let build: { exitCode: number | null; output: string } = { exitCode: null, output: "" };
let stories: StoryIndexEntry[] = [];

function builtEntries(type: string): StoryIndexEntry[] {
  const index = JSON.parse(readFileSync(join(staticStorybookDirectory, "index.json"), "utf8")) as {
    entries: Record<string, StoryIndexEntry>;
  };
  return Object.values(index.entries).filter((entry) => entry.type === type);
}

analyseTheLibraryFirst();

beforeAll(async () => {
  build = await runVp(
    join(import.meta.dirname, ".."),
    ["run", staticBuildScript],
    { [telemetryUrlVariable]: telemetry.url },
    buildTimeout,
  );
  stories = build.exitCode === 0 ? builtEntries("story") : [];
  docs = build.exitCode === 0 ? builtEntries(docsEntry) : [];
}, buildTimeout + childRunMargin);

test("the scripts of the Storybook package are the ones this test runs under the telemetry collector", () => {
  expect(Object.keys(manifestAt(storybookAppManifest).scripts ?? {})).toEqual(
    scriptsRunUnderTheCollector,
  );
});

test(
  "the static build succeeds and sends no Storybook telemetry",
  { tags: ["rule:static-build-broken-story-run"] },
  () => {
    expect(build.exitCode, build.output).toBe(0);
    expect(stories.length).toBeGreaterThan(0);
    expect(telemetry.received()).toEqual([]);
  },
);

test(
  "every component the library exports has a docs page, and no other page of the story index has one",
  { tags: ["rule:public-prop-component-library"] },
  () => {
    const components = Object.keys(libraryComponentProps());

    expect(components.length).toBeGreaterThan(0);
    expect(new Set(docs.map(({ title }) => title))).toEqual(new Set(components));
  },
);
