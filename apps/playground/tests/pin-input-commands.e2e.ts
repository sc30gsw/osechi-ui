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

const test = base.extend(
  showsOnly(
    "../src/sections/PinInputCommandsSection.tsx",
    "../src/sections/PinInputSection.tsx",
    "../src/sections/FieldDetailsSection.tsx",
  ),
);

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
    const { cells, press, shown, focused, state } = driveOf(page);
    const everyCell = await cells.all();
    const filledIn = { image: "fill", parts: everyCell };
    const startedAgain = { image: "start-again", parts: everyCell };
    const moved = { image: "move", parts: [cells.nth(1), cells.nth(2)] };

    expect(await state()).toBe("0 of 4 filled");
    await caption(browser, component, "「Fill in the sample」を押す前：4 つの欄は空。", filledIn);
    await press("sample");
    await expect.poll(shown).toEqual(sampleCode.split(""));
    expect(await state()).toBe(`The code is ${sampleCode}`);
    await caption(browser, component, "押した後：4 つの欄がすべて埋まった。", filledIn);

    await caption(
      browser,
      component,
      "「Start again」を押す前：コードが入っている。",
      startedAgain,
    );
    await press("again");
    await expect.poll(shown).toEqual(["", "", "", ""]);
    expect(await focused()).toBe(0);
    await caption(
      browser,
      component,
      "押した後：空になり、最初の欄に入力位置がある。",
      startedAgain,
    );

    await page.keyboard.type("12", { delay: 200 });
    await expect.poll(state).toBe("2 of 4 filled");
    expect(await focused()).toBe(2);
    await caption(browser, component, "「Previous cell」を押す前：入力位置は 3 番目の欄。", moved);
    await press("previous");
    await expect.poll(focused).toBe(1);
    await caption(
      browser,
      component,
      "「Previous cell」を押した後：入力位置は 2 番目の欄。",
      moved,
    );
    await press("next");
    await expect.poll(focused).toBe(2);
    await caption(
      browser,
      component,
      "「Next cell」を押した後：入力位置は 3 番目の欄に戻る。",
      moved,
    );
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
    await caption(
      browser,
      component,
      "スクリプトが動く前に「Start again」を押した後：打った 9 は消え、欄は空。",
    );
  });
});
