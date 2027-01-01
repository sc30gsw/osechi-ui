import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import { join } from "node:path";
import { expect, inject, test } from "vite-plus/test";
import { packagesBuiltVariable } from "#/tests/support/build-packages.ts";
import { packagesBuiltFirst } from "#/tests/support/project-setups.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";
import { allProjectSettings } from "#/tests/support/run-settings.ts";

const checkerProject = "rules";
const timedProjects = ["browser", "node"] as const;

function isOf(name: string, project: string): boolean {
  return name === project || name.startsWith(`${project} (`);
}

test(`the ${checkerProject} project's sequence group comes before that of every other project`, () => {
  const settings = allProjectSettings(
    `whether the ${checkerProject} project runs before the others`,
  );
  const others = Object.entries(settings).filter(([name]) => name !== checkerProject);

  expect(Math.min(...others.map(([, { groupOrder }]) => groupOrder))).toBeGreaterThan(
    settings[checkerProject].groupOrder,
  );
});

test("every project builds the packages, with no GIT_ variable left, before any of its tests can read what they build", () => {
  const settings = inject("runSettingsOfEachProject");
  const unbuilt = Object.entries(settings)
    .filter(
      ([, { globalSetup }]) =>
        globalSetup.slice(0, packagesBuiltFirst.length).join() !== packagesBuiltFirst.join(),
    )
    .map(
      ([name, { globalSetup }]) =>
        `${name}: its global setups start with ${globalSetup.join(", ") || "nothing"}. Start them with ${packagesBuiltFirst.join(" and ")}, so a run of this project alone reads a fresh dist.`,
    );

  expect(Object.keys(settings).length).toBeGreaterThan(0);
  expect(unbuilt).toEqual([]);
});

test(
  "no browser project saves a screenshot when a test fails: every project whose browser is enabled resolves screenshotFailures to false",
  { tags: ["rule:browser-project-saves-screenshot"] },
  () => {
    const settings = allProjectSettings(
      "whether every project whose browser is enabled saves no screenshot",
    );
    const inABrowser = Object.entries(settings).filter(([, { browser }]) => browser.enabled);
    const screenshotting = inABrowser
      .filter(([, { browser }]) => browser.screenshotFailures)
      .map(
        ([name]) =>
          `${name}: it saves a screenshot of each failed test. Set screenshotFailures: false in the browser block of scripts/browser-instances.ts; a failure reports values, not pixels.`,
      );

    expect(inABrowser.length).toBeGreaterThan(0);
    expect(screenshotting).toEqual([]);
  },
);

test.for(timedProjects)(
  "the %s project runs in a sequence group no other project shares, so no other project's engines load the machine while its timed properties run",
  { tags: ["rule:rules-project-runs-test"] },
  (timed) => {
    const settings = allProjectSettings(
      `whether the ${timed} project shares a sequence group with another project`,
    );
    const isTimed = (name: string) => isOf(name, timed);
    const timedGroups = new Set(
      Object.entries(settings)
        .filter(([name]) => isTimed(name))
        .map(([, { groupOrder }]) => groupOrder),
    );
    const sharing = Object.entries(settings)
      .filter(([name, { groupOrder }]) => !isTimed(name) && timedGroups.has(groupOrder))
      .map(
        ([name, { groupOrder }]) =>
          `${name}: it runs in sequence group ${groupOrder} beside the ${timed} project. Give the ${timed} project a group of its own in vite.config.ts.`,
      );

    expect(timedGroups.size).toBeGreaterThan(0);
    expect(sharing).toEqual([]);
  },
);

test(
  `the build setup skips the build when ${packagesBuiltVariable} says that vp run verify has built the packages, so verify builds them once`,
  { tags: ["rule:test-reads-stale-build"] },
  () => {
    const built = join(repositoryRoot, "packages/core/dist/index.js");
    const before = statSync(built).mtimeMs;
    const run = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'const { setup } = await import("#/tests/support/build-packages.ts"); setup();',
      ],
      {
        cwd: repositoryRoot,
        env: { ...process.env, [packagesBuiltVariable]: "production" },
        encoding: "utf8",
      },
    );

    expect(run.status, run.stderr).toBe(0);
    expect(statSync(built).mtimeMs, "tests/support/build-packages.ts rebuilt the packages").toBe(
      before,
    );
  },
);
