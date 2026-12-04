import { expect, test } from "vite-plus/test";
import { uiSdkStrict } from "#/tests/support/project-setups.ts";
import { allProjectSettings } from "#/tests/support/run-settings.ts";

test(
  "every project sets the UI SDK's strict mode from one setup file, so a development warning fails the test that raised it",
  { tags: ["rule:ui-sdk-strict-every-project"] },
  () => {
    const settings = allProjectSettings("whether every project sets the UI SDK's strict mode");
    const lacking = Object.entries(settings)
      .filter(([, { setupFiles }]) => !setupFiles.includes(uiSdkStrict))
      .map(
        ([name]) =>
          `${name}: its setupFiles lack ${uiSdkStrict}, so an SDK development warning in its tests only prints. Give the project the setup through withUiSdkStrict in vite.config.ts.`,
      );

    expect(Object.keys(settings).length).toBeGreaterThan(0);
    expect(lacking).toEqual([]);
  },
);
