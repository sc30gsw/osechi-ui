import { lateFolders } from "#/src/sections/breadcrumbs-setups.ts";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  changeThePathWhileOthersWait,
  expectLoadedPaths,
  latePaths,
  loadedPathIn,
} from "#/tests/support/breadcrumbs.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/BreadcrumbsLoadedSection.tsx"));

const component = "Breadcrumbs";

describe("Breadcrumbs of loaded folders", () => {
  test("a path of loaded folders shows each of them once with a separator between each two, and a folder that comes and goes is cleaned up", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "breadcrumbs-loaded", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "breadcrumbs-loaded");
    const drawnIn = (name: string) => loadedPathIn(hydrated, name);
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();

    await caption(browser, component, "Before: every folder is loaded, and two are pinned");
    await expectLoadedPaths(hydrated);

    await press("Toggle the pinned folder");
    await caption(
      browser,
      component,
      "After Toggle the pinned folder: both pinned folders are gone",
    );
    await expect.poll(() => drawnIn("Toggled")).toEqual(["Current"]);
    await press("Count removals");
    await expect.poll(() => section.locator("output").textContent()).toBe("1");

    await press("Toggle the pinned folder");
    await caption(browser, component, "After it is pressed again: both are back");
    await expect.poll(() => drawnIn("Toggled")).toEqual(["Pinned", ">", "Starred", ">", "Current"]);
  });

  test("a folder that arrives after the page is hydrated joins its path once, behind a separator", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    await openHydrated(app, browser, withParameter(pagePath, lateFolders));
    await focusOn(browser, "breadcrumbs-loaded", component);
    await expectLoadedPaths(hydrated, latePaths);
    await caption(browser, component, "The late text and the late page stand between two buttons");
  });

  test("a path that changes while another path still waits for its folder shows its new folders", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    await changeThePathWhileOthersWait(app, hydrated, pagePath);
    await expectLoadedPaths(hydrated, latePaths);
    await focusOn(browser, "breadcrumbs-loaded", component);
    await caption(browser, component, "After Open the settings: Settings follows Home");
  });
});
