import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  pinCommandsNames,
  pinCommandsSectionId,
  sampleCode,
} from "#/src/sections/pin-input-commands-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PinInputCommandsSection.tsx"));

const component = "PinInput";

describe("a pin input of the playground that buttons outside it drive", () => {
  test("buttons fill, clear and move through the cells, and the page reads the code as the user types it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pinCommandsSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, pinCommandsSectionId);
    const press = (name: keyof typeof pinCommandsNames) =>
      section.getByRole("button", { name: pinCommandsNames[name], exact: true }).click();
    const cells = section.getByLabel(pinCommandsNames.cell);
    const shown = () =>
      cells.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
    const focused = () =>
      cells.evaluateAll((inputs) => inputs.findIndex((input) => input === document.activeElement));
    const state = () =>
      section.getByRole("status", { name: pinCommandsNames.state, exact: true }).textContent();

    expect(await state()).toBe("0 of 4 filled");
    await caption(browser, component, "Before: four empty cells, and buttons beside them.");
    await press("sample");
    await expect.poll(shown).toEqual(sampleCode.split(""));
    expect(await state()).toBe(`The code is ${sampleCode}`);
    await caption(browser, component, "Fill, after: a button filled in the code.");

    await press("again");
    await expect.poll(shown).toEqual(["", "", "", ""]);
    expect(await focused()).toBe(0);
    await caption(
      browser,
      component,
      "Start again, after: empty, and the first cell has the focus.",
    );

    await page.keyboard.type("12", { delay: 200 });
    await expect.poll(state).toBe("2 of 4 filled");
    await press("previous");
    await expect.poll(focused).toBe(1);
    await press("next");
    await expect.poll(focused).toBe(2);
    await caption(browser, component, "Move, after: the buttons go back a cell and on again.");
  });
});
