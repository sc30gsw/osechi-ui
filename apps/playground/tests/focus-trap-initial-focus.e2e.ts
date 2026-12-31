import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(
  showsOnly("../src/sections/ModalSection.tsx", "../src/sections/PortalSection.tsx"),
);

const component = "FocusTrap.InitialFocus";

function sectionOn(hydrated: Browser, id: string) {
  const page = playwrightPage(hydrated);
  const press = (name: string) =>
    inSection(page, id).getByRole("button", { name, exact: true }).click();
  const focused = () =>
    page.evaluate(() => {
      const active = document.activeElement;
      return {
        name: active?.getAttribute("aria-label") ?? active?.textContent,
        width: Math.round((active?.getBoundingClientRect().width ?? 0) * 100) / 100,
      };
    });
  return { page, press, focused, focusedName: async () => (await focused()).name };
}

describe("the first focus of a trap that holds a FocusTrap.InitialFocus", () => {
  test("goes to hidden text in place of the first button, and Tab then goes to that button", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "portal", component);
    const { page, press, focused, focusedName } = sectionOn(hydrated, "portal");

    await press("Hold focus");
    await expect.poll(focusedName).toBe("First in the trap");
    await caption(
      browser,
      component,
      "Before (off). Hold focus was turned on, and focus is on the first button of the box.",
    );
    await page.keyboard.press("Escape");

    await press("Start on a hidden element");
    await press("Hold focus");
    await expect.poll(focused).toEqual({ name: "Two buttons", width: 1 });
    await caption(
      browser,
      component,
      "After (on). Hold focus was turned on, and no button has focus. It is on hidden text: Two buttons.",
    );

    await page.keyboard.press("Tab");
    await expect.poll(focusedName).toBe("First in the trap");
    await caption(browser, component, "Tab was pressed. Focus is on the first button.");
  });

  test("goes to hidden text in place of a Modal's Close button", async ({ browser, hydrated }) => {
    await focusOn(browser, "modal", component, [], "bottom");
    const { page, press, focused, focusedName } = sectionOn(hydrated, "modal");

    await press("Open modal");
    await expect.poll(focusedName).toBe("Close");
    await caption(browser, component, "Before (off). The Modal opened with focus on Close.");
    await page.keyboard.press("Escape");
    await expect.poll(focusedName).toBe("Open modal");

    await press("Start on a hidden element");
    await press("Open modal");
    await expect.poll(focused).toEqual({ name: "Name and content", width: 1 });
    await caption(
      browser,
      component,
      "After (on). The Modal opened with focus on hidden text: Name and content.",
    );
  });
});
