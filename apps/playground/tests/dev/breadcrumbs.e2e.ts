import type config from "../../../../e2e.dev.config.ts";
import { expectLoadedPaths } from "#/tests/support/breadcrumbs.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = test.extend<{}, {}, typeof config>({});
const configuredTest = base.extend(showsOnly("../../src/sections/BreadcrumbsLoadedSection.tsx"));

configuredTest(
  "each path of loaded folders shows every folder once, and the page reports nothing while it hydrates",
  async ({ hydrated }) => {
    await expectLoadedPaths(hydrated);
  },
);
