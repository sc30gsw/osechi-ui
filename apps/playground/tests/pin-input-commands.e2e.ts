import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import {
  pinCommandsNames,
  pinCommandsSectionId,
  sampleCode,
} from "#/src/sections/pin-input-commands-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { holdTheScriptBack } from "#/tests/support/held-script.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PinInputCommandsSection.tsx"));

const component = "PinInput";

function driveOf(page: Page) {
  const section = inSection(page, pinCommandsSectionId);
  const cells = section.getByLabel(pinCommandsNames.cell);
  return {
    cells,
    press: (name: keyof typeof pinCommandsNames) =>
      section.getByRole("button", { name: pinCommandsNames[name], exact: true }).click(),
    shown: () =>
      cells.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value)),
    focused: () =>
      cells.evaluateAll((inputs) => inputs.findIndex((input) => input === document.activeElement)),
    state: () =>
      section.getByRole("status", { name: pinCommandsNames.state, exact: true }).textContent(),
  };
}

describe("a pin input of the playground that buttons outside it drive", () => {
  test("buttons fill, clear and move through the cells, and the page reads the code as the user types it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pinCommandsSectionId, component);
    const page = playwrightPage(hydrated);
    const { press, shown, focused, state } = driveOf(page);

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

  test("a button pressed before the page's script runs drops the digits typed before it", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const { cells, press, shown, focused, state } = driveOf(page);
    const { run, stop } = await holdTheScriptBack(page, cells.last());
    await cells.first().click();
    await page.keyboard.type("9");
    await press("again");
    await run();
    await expect.poll(focused).toBe(0);
    await expect.poll(shown).toEqual(["", "", "", ""]);
    expect(await state()).toBe("0 of 4 filled");
    await stop();
    await focusOn(browser, pinCommandsSectionId, component);
    await caption(browser, component, "Start again was pressed before the script ran.");
  });
});
