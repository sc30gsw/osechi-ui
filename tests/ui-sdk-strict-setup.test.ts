import { expect, test } from "vite-plus/test";
import { allProjectSettings } from "#/tests/support/run-settings.ts";

const strictSetup = "tests/support/ui-sdk-strict.ts";

const projectsThatMountNothing = ["rules", "story spec"] as const;

function isOf(name: string, project: string): boolean {
  return name === project || name.startsWith(`${project} (`);
}

test(
  "every project that can mount a library component sets the UI SDK's strict mode from one setup file, so a development warning fails the test that raised it",
  { tags: ["rule:ui-sdk-strict-every-project"] },
  () => {
    const settings = allProjectSettings(
      "whether every project that can mount a library component sets the UI SDK's strict mode",
    );
    const lacking = Object.entries(settings)
      .filter(([name]) => !projectsThatMountNothing.some((exempt) => isOf(name, exempt)))
      .filter(([, { setupFiles }]) => !setupFiles.includes(strictSetup))
      .map(
        ([name]) =>
          `${name}: its setupFiles lack ${strictSetup}, so an SDK development warning in its tests only prints. List ${strictSetup} in its setupFiles.`,
      );

    expect(lacking).toEqual([]);
  },
);
