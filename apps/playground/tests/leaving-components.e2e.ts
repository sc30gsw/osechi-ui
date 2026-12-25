import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/LeavingComponentsSection.tsx"));

const sectionId = "leaving-components";

describe("the components that leave a freshly hydrated page", () => {
  test("createFocusWithin calls onBlur when focus leaves its element, and not when its component leaves the page", async ({
    browser,
    hydrated,
  }) => {
    const name = "createFocusWithin";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const blurs = section.getByTestId("leaving-components-blurs");
    const note = section.getByLabel("Note", { exact: true });

    await note.click();
    await caption(browser, name, "Before: focus is in the note. onBlur has not run.");
    expect(await blurs.textContent()).toBe("0");
    await note.blur();
    await expect.poll(() => blurs.textContent()).toBe("1");
    await caption(browser, name, "After focus leaves the note: onBlur ran once.");
    await section.getByRole("button", { name: "Remove the note", exact: true }).click();
    await section.getByText("The note is gone", { exact: true }).waitFor();
    await caption(
      browser,
      name,
      "After Remove the note: it is gone, and onBlur did not run again.",
    );
    expect(await blurs.textContent()).toBe("1");
  });

  test("createDisclosure calls onClose when it is closed, and not when its component closes it in a cleanup", async ({
    browser,
    hydrated,
  }) => {
    const name = "createDisclosure";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const closes = section.getByTestId("leaving-components-closes");
    const details = section.getByRole("button", { name: "Details", exact: true });

    await caption(browser, name, "Before: the panel is open. onClose has not run.");
    expect(await closes.textContent()).toBe("0");
    await details.click();
    await expect.poll(() => closes.textContent()).toBe("1");
    await caption(browser, name, "After a click on Details: it is closed, and onClose ran once.");
    await details.click();
    await expect.poll(() => details.getAttribute("aria-expanded")).toBe("true");
    await caption(browser, name, "After another click: the panel is open again.");
    await section.getByRole("button", { name: "Remove the panel", exact: true }).click();
    await section.getByText("The panel is gone", { exact: true }).waitFor();
    await caption(
      browser,
      name,
      "After Remove the panel: it is gone, and onClose did not run again.",
    );
    expect(await closes.textContent()).toBe("1");
  });
});
