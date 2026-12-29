import { expect, test } from "vite-plus/test";
import {
  elementsByIdentity,
  fullscreenRefused,
  pointerAway,
  uiSdkStrict,
} from "#/tests/support/project-setups.ts";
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

test("every browser project takes the pointer away before each test file", () => {
  const settings = Object.entries(
    allProjectSettings("whether every browser project takes the pointer away"),
  ).filter(([, { browser }]) => browser.enabled);
  const lacking = settings
    .filter(([, { setupFiles }]) => !setupFiles.includes(pointerAway))
    .map(
      ([name]) =>
        `${name}: its setupFiles lack ${pointerAway}, so the pointer stays where the last test file of the same page left it, and holds or opens what the next one shows there. Give the project the setup through withBrowserSetups in vite.config.ts.`,
    );

  expect(settings.length).toBeGreaterThan(0);
  expect(lacking).toEqual([]);
});

test("every browser project compares elements by identity", () => {
  const settings = Object.entries(
    allProjectSettings("whether every browser project compares elements by identity"),
  ).filter(([, { browser }]) => browser.enabled);
  const lacking = settings
    .filter(([, { setupFiles }]) => !setupFiles.includes(elementsByIdentity))
    .map(
      ([name]) =>
        `${name}: its setupFiles lack ${elementsByIdentity}, so toEqual there takes an element drawn again for the one it replaced. Give the project the setup through withBrowserSetups in vite.config.ts.`,
    );

  expect(settings.length).toBeGreaterThan(0);
  expect(lacking).toEqual([]);
});

test("every browser project refuses the browser's own fullscreen, unless it runs one file at a time", () => {
  const settings = Object.entries(
    allProjectSettings("whether every shared browser refuses fullscreen"),
  ).filter(([, { browser }]) => browser.enabled);
  const lacking = settings
    .filter(
      ([, { setupFiles, maxWorkers }]) => maxWorkers > 1 && !setupFiles.includes(fullscreenRefused),
    )
    .map(
      ([name]) =>
        `${name}: its setupFiles lack ${fullscreenRefused}, so a fullscreen test there passes or fails by what the other pages of its browser do. Give the project the setup through withBrowserSetups in vite.config.ts.`,
    );

  expect(settings.length).toBeGreaterThan(0);
  expect(lacking).toEqual([]);
});
