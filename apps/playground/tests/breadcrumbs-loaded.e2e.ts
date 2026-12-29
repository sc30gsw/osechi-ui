import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  changeThePathWhileOthersWait,
  expectLoadedPaths,
  latePaths,
  loadedPathIn,
  openWhileFoldersWait,
} from "#/tests/support/breadcrumbs.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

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

    const pinned = {
      image: "toggle-the-pinned-folder",
      parts: [
        section.getByRole("navigation", { name: "Toggled", exact: true }),
        section.getByRole("button", { name: "Toggle the pinned folder", exact: true }),
      ],
    };
    await caption(
      browser,
      component,
      "押す前：どのフォルダーも届いて並び、Pinned と Starred がある。",
      pinned,
    );
    await expectLoadedPaths(hydrated);

    await press("Toggle the pinned folder");
    await caption(
      browser,
      component,
      "押した後：Pinned と Starred が、区切りと一緒に消えた。",
      pinned,
    );
    await expect.poll(() => drawnIn("Toggled")).toEqual(["Current"]);
    await press("Count removals");
    await expect.poll(() => section.locator("output").textContent()).toBe("1");

    await press("Toggle the pinned folder");
    await caption(browser, component, "もう一度押した後：Pinned と Starred が戻った。", pinned);
    await expect.poll(() => drawnIn("Toggled")).toEqual(["Pinned", ">", "Starred", ">", "Current"]);
  });

  test("a folder that arrives after the page is hydrated joins its path once, behind a separator", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    await openWhileFoldersWait(app, hydrated, pagePath);
    const section = inSection(playwrightPage(hydrated), "breadcrumbs-loaded");
    const late = {
      image: "late-folders",
      parts: [
        section.getByRole("navigation", { name: "A late text beside a button", exact: true }),
        section.getByRole("navigation", { name: "A late page without a fallback", exact: true }),
      ],
    };
    await focusOn(browser, "breadcrumbs-loaded", component);
    await caption(browser, component, "届く前：Home と More の間は、まだ空いている。", late);
    await playwrightPage(hydrated).waitForLoadState("load");
    await expectLoadedPaths(hydrated, latePaths);
    await caption(
      browser,
      component,
      "届いた後：2026 と Data が、区切り 1 つと一緒に間へ入った。",
      late,
    );
  });

  test("a path that changes while another path still waits for its folder shows its new folders", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    await openWhileFoldersWait(app, hydrated, pagePath);
    const section = inSection(playwrightPage(hydrated), "breadcrumbs-loaded");
    const settings = {
      image: "change-while-others-wait",
      parts: [
        section.getByRole("navigation", { name: "Changed while others wait", exact: true }),
        section.getByRole("button", { name: "Open the settings", exact: true }),
        section.getByRole("navigation", { name: "A late page without a fallback", exact: true }),
      ],
    };
    await focusOn(browser, "breadcrumbs-loaded", component);
    await caption(
      browser,
      component,
      "押す前：Home、Library、Data が並び、下の道のりは Data を待っている。",
      settings,
    );
    await changeThePathWhileOthersWait(hydrated);
    await caption(
      browser,
      component,
      "押した後：待つ間に、Home と Settings だけに変わった。",
      settings,
    );
    await playwrightPage(hydrated).waitForLoadState("load");
    await expectLoadedPaths(hydrated, latePaths);
  });
});
