import { describe } from "@e2e-dev/web";
import { expect } from "e2e";

import {
  codeFromAMessage,
  pinInputSettingsNames,
  pinInputSettingsSectionId,
  type pinInputSettingsToggles,
} from "#/src/sections/pin-input-settings-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PinInputSettingsSection.tsx"));

const component = "PinInput settings";

describe("the settings of a pin input in the playground", () => {
  test("each setting reaches every cell, and a code shown later takes the focus", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pinInputSettingsSectionId, component);
    const section = inSection(playwrightPage(hydrated), pinInputSettingsSectionId);
    const cells = section
      .getByRole("group", { name: pinInputSettingsNames.live, exact: true })
      .locator("input:not([type=hidden])");
    const eachCell = (attribute: string) =>
      cells.evaluateAll(
        (inputs, name) => [...new Set(inputs.map((input) => input.getAttribute(name)))],
        attribute,
      );
    const flip = (name: (typeof pinInputSettingsToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();

    await caption(browser, component, "Before: the cells are empty.");
    expect(await eachCell("autocomplete")).toEqual([codeFromAMessage]);
    await flip("Offer no code from a message");
    await expect.poll(() => eachCell("autocomplete")).toEqual(["off"]);
    expect(await eachCell("type")).toEqual(["text"]);
    await flip("Use the phone's dial pad");
    await expect.poll(() => eachCell("type")).toEqual(["tel"]);
    expect(await eachCell("inputmode")).toEqual(["tel"]);
    await flip("Ask for a decimal keyboard");
    await expect.poll(() => eachCell("inputmode")).toEqual(["decimal"]);
    await flip("Show a mark in empty cells");
    await expect.poll(() => eachCell("placeholder")).toEqual(["○"]);
    await caption(browser, component, "Placeholder, after: a ring stands in every empty cell.");
    await flip("Name every cell");
    await expect.poll(() => eachCell("aria-label")).toEqual(["One character of the bank code"]);

    await section
      .getByRole("button", { name: pinInputSettingsNames.latePlace, exact: true })
      .click();
    const late = section.getByRole("group", { name: pinInputSettingsNames.late, exact: true });
    await expect
      .poll(() => late.evaluate((group) => group.contains(document.activeElement)))
      .toBe(true);
    await caption(browser, component, "autoFocus, after: the new code took the focus as it came.");
  });
});
