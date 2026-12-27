import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

const component = "Breadcrumbs";

describe("Breadcrumbs in a freshly hydrated page", () => {
  test("a folder opened joins the path behind a separator, a link goes back to its folder, and each setting changes the separators", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "breadcrumbs", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "breadcrumbs");
    const path = section.getByRole("navigation", { name: "Path", exact: true });
    const separators = path.locator(".osechi-Breadcrumbs-separator");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const drawn = () =>
      path.evaluate((root) =>
        [...root.children].map((part) => (part.ariaHidden === "true" ? ">" : part.textContent)),
      );
    const eachSeparator = () =>
      separators.evaluateAll((all) =>
        all.map((separator) => {
          const { marginInlineEnd, marginInlineStart } = getComputedStyle(separator);
          const icon = separator.querySelector("svg");
          return {
            text: separator.textContent,
            icon: icon === null ? 0 : icon.getBoundingClientRect().width,
            margins: [marginInlineStart, marginInlineEnd],
          };
        }),
      );

    await caption(browser, component, "Before: the path is Home, then Library, the current page.");
    expect(await drawn()).toEqual(["Home", ">", "Library"]);
    expect(await path.locator("[aria-current]").textContent()).toBe("Library");

    await press("Open the next folder");
    await caption(
      browser,
      component,
      "After Open the next folder: Library is a link, and Data follows it behind a second chevron.",
    );
    expect(await drawn()).toEqual(["Home", ">", "Library", ">", "Data"]);
    expect(await path.locator("[aria-current]").textContent()).toBe("Data");

    await path.getByRole("link", { name: "Home", exact: true }).click();
    await caption(browser, component, "After a click on Home: only Home is left, with no chevron.");
    expect(await drawn()).toEqual(["Home"]);
    await press("Open the next folder");
    await press("Open the next folder");

    await caption(browser, component, "Slashes: before (off). A chevron stands between folders.");
    const chevron = { text: "", icon: 12, margins: ["4px", "6px"] };
    expect(await eachSeparator()).toEqual([chevron, chevron]);
    await press("Slashes");
    await caption(browser, component, "Slashes: after (on). A slash stands there.");
    const slash = { text: "/", icon: 0, margins: ["4px", "6px"] };
    expect(await eachSeparator()).toEqual([slash, slash]);
    await press("Slashes");

    await caption(browser, component, "Dots: before (off). A chevron stands between folders.");
    expect(await eachSeparator()).toEqual([chevron, chevron]);
    await press("Dots");
    await caption(browser, component, "Dots: after (on). A dot that the app draws stands there.");
    const dot = { text: "", icon: 4, margins: ["4px", "6px"] };
    expect(await eachSeparator()).toEqual([dot, dot]);
    await press("Dots");

    await caption(
      browser,
      component,
      "Wide margins: before (off). A chevron is 4 pixels after a folder, 6 before the next.",
    );
    await press("Wide margins");
    await caption(browser, component, "Wide margins: after (on). It has 16 pixels on both sides.");
    const wide = { ...chevron, margins: ["16px", "16px"] };
    expect(await eachSeparator()).toEqual([wide, wide]);
  });

  test("a path of loaded folders shows each of them once with a separator between each two, and a folder that comes and goes is cleaned up", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "breadcrumbs-loaded", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "breadcrumbs-loaded");
    const drawnIn = (name: string) =>
      section
        .getByRole("navigation", { name, exact: true })
        .evaluate((root) =>
          [...root.children].map((part) => (part.ariaHidden === "true" ? ">" : part.textContent)),
        );
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const loaded = ["Home", ">", "Library", ">", "Data"];

    await caption(browser, component, "The folders, the page and the year are loaded");
    await expect.poll(() => drawnIn("Loaded whole")).toEqual(loaded);
    await expect.poll(() => drawnIn("Loaded inside")).toEqual([...loaded, ">", "2026"]);

    await press("Toggle the pinned folder");
    await caption(browser, component, "The pinned folders are gone");
    await expect.poll(() => drawnIn("Toggled")).toEqual(["Current"]);
    await press("Count removals");
    await expect.poll(() => section.locator("output").textContent()).toBe("1");

    await press("Toggle the pinned folder");
    await caption(browser, component, "The pinned folders are back");
    await expect.poll(() => drawnIn("Toggled")).toEqual(["Pinned", ">", "Starred", ">", "Current"]);
  });
});
