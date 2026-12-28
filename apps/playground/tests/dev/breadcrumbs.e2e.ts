import type config from "../../../../e2e.dev.config.ts";
import { lateFolders } from "#/src/sections/breadcrumbs-setups.ts";
import { expectLoadedPaths, latePaths } from "#/tests/support/breadcrumbs.ts";
import { openHydrated, test } from "#/tests/support/e2e-playground.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";

const base = test.extend<{}, {}, typeof config>({});
const configuredTest = base.extend(showsOnly("../../src/sections/BreadcrumbsLoadedSection.tsx"));

configuredTest(
  "each path of loaded folders shows every folder once, and the page reports nothing while it hydrates",
  async ({ hydrated }) => {
    await expectLoadedPaths(hydrated);
  },
);

configuredTest(
  "a folder that arrives after the page is hydrated joins its path once, and the page reports nothing",
  async ({ app, browser, hydrated, pagePath }) => {
    await openHydrated(app, browser, withParameter(pagePath, lateFolders));
    await expectLoadedPaths(hydrated, latePaths);
  },
);
