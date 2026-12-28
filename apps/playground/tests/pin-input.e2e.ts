import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import {
  digitName,
  pinInputNames,
  pinInputSectionId,
  type pinInputToggles,
} from "#/src/sections/pin-input-setups.ts";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PinInputSection.tsx"));

const component = "PinInput";
const clientScript = "**/assets/**/*.js";

function driveOf(page: Page) {
  const section = inSection(page, pinInputSectionId);
  const cellsOf = (group: typeof section) => group.locator("input:not([type=hidden])");
  const live = cellsOf(section.locator(`[role=group][aria-label="${pinInputNames.live}"]`));
  const voucher = cellsOf(section.locator("form [role=group]"));
  const shownIn = (cells: typeof live) =>
    cells.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));
  const focusedIn = (cells: typeof live) =>
    cells.evaluateAll((inputs) =>
      inputs.findIndex((input) => input === input.ownerDocument.activeElement),
    );
  return {
    section,
    live,
    voucher,
    shown: () => shownIn(live),
    shownVoucher: () => shownIn(voucher),
    focused: () => focusedIn(live),
    focusedVoucher: () => focusedIn(voucher),
    told: (name: string) => section.getByRole("status", { name, exact: true }).textContent(),
    press: (name: (typeof pinInputToggles)[number] | "Send the voucher" | "Reset the form") =>
      section.getByRole("button", { name, exact: true }).click(),
    styleOf: (property: string) =>
      live
        .first()
        .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property),
    paste: (text: string) =>
      page.evaluate((pasted) => {
        const clipboardData = new DataTransfer();
        clipboardData.setData("text/plain", pasted);
        const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
        Object.defineProperty(event, "clipboardData", { value: clipboardData });
        document.activeElement?.dispatchEvent(event);
      }, text),
  };
}

async function withTheScriptHeldBack(page: Page) {
  const isHydrated = () =>
    page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(clientScript, async (route) => {
    await released;
    await route.continue();
  });
  await page.reload({ waitUntil: "commit" });
  await driveOf(page).voucher.nth(3).waitFor();
  return {
    run: async () => {
      expect(await isHydrated()).toBe(false);
      release();
      await expect.poll(isHydrated).toBe(true);
    },
    stop: () => page.unroute(clientScript),
  };
}

describe("the pin inputs of the playground", () => {
  test("typed digits fill the cells one after another, a letter is turned away, Backspace goes back, a paste fills them all, and the app hears each change and one completed code", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pinInputSectionId, component);
    const page = playwrightPage(hydrated);
    const { live, shown, focused, told, press, paste } = driveOf(page);
    const type = (text: string) => page.keyboard.type(text, { delay: 250 });

    await caption(browser, component, "Type: before. Six cells are empty.");
    expect(await shown()).toEqual(["", "", "", "", "", ""]);
    await live.first().click();
    await type("123");
    await expect.poll(shown).toEqual(["1", "2", "3", "", "", ""]);
    expect(await focused()).toBe(3);
    await caption(browser, component, "Type: after. Each digit moved the focus to the next cell.");

    await type("x");
    expect(await shown()).toEqual(["1", "2", "3", "", "", ""]);
    expect(await focused()).toBe(3);
    await caption(browser, component, "A letter was typed. The cells take digits only.");

    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await expect.poll(shown).toEqual(["1", "2", "", "", "", ""]);
    expect(await focused()).toBe(1);
    await caption(browser, component, "Backspace: the focus went back, and the 3 is gone.");

    expect(await told("Completed")).toBe("");
    await paste("482 913");
    await expect.poll(shown).toEqual(["4", "8", "2", "9", "1", "3"]);
    await expect.poll(() => told("Completed")).toBe("482913");
    expect(await told("Asked for")).toBe("482913");
    await caption(browser, component, "Paste: 482 913 fills every cell, and the code is complete.");

    await live.nth(1).click();
    await caption(browser, component, "Delete: before. The second cell shows an 8.");
    await page.keyboard.press("Delete");
    await expect.poll(shown).toEqual(["4", "", "2", "9", "1", "3"]);
    expect(await told("Asked for")).toBe("4 2913");
    await caption(browser, component, "Delete: after. The cell is empty, and no digit moved.");
    await page.keyboard.press("8");
    await expect.poll(shown).toEqual(["4", "8", "2", "9", "1", "3"]);

    await press("Refuse every change");
    await caption(browser, component, "Refuse: before. The app will keep 482913.");
    await live.first().click();
    await type("7");
    await expect.poll(() => told("Asked for")).toBe("782913");
    await expect.poll(shown).toEqual(["4", "8", "2", "9", "1", "3"]);
    await caption(browser, component, "Refuse: after. 782913 was asked for, 482913 is shown.");
  });

  test("each setting changes the cells", async ({ browser, hydrated }) => {
    await focusOn(browser, pinInputSectionId, component);
    const page = playwrightPage(hydrated);
    const { live, shown, focused, press, styleOf } = driveOf(page);
    const cell = live.first();
    const leftOf = (index: number) =>
      live.nth(index).evaluate((element) => element.getBoundingClientRect().left);

    await live.first().click();
    await page.keyboard.type("12");
    await expect.poll(shown).toEqual(["1", "2", "", "", "", ""]);

    await caption(browser, component, "Disabled: before (off).");
    expect(await styleOf("opacity")).toBe("1");
    await press("Turn the code off");
    await expect.poll(() => cell.isDisabled()).toBe(true);
    expect(await styleOf("opacity")).toBe("0.5");
    await caption(browser, component, "Disabled: after (on). The cells are half as strong.");
    await press("Turn the code off");

    await caption(browser, component, "Read only: before (off). A cell takes another digit.");
    await press("Only show the code");
    await expect.poll(() => cell.isEditable()).toBe(false);
    await cell.click();
    await page.keyboard.type("9");
    expect(await shown()).toEqual(["1", "2", "", "", "", ""]);
    await caption(browser, component, "Read only: after (on). A 9 was typed, and the 1 stays.");
    await press("Only show the code");

    await caption(browser, component, "Error: before (off).");
    await press("Show the error");
    await expect.poll(() => cell.getAttribute("aria-invalid")).toBe("true");
    await expect.poll(() => styleOf("outline-width")).toBe("1px");
    await caption(browser, component, "Error: after (on). The lines are red.");
    await press("Show the error");

    await caption(browser, component, "Success: before (off).");
    const line = await styleOf("outline-color");
    await press("Show the success");
    await expect.poll(() => styleOf("outline-color")).not.toBe(line);
    expect(await cell.getAttribute("aria-invalid")).toBeNull();
    await caption(browser, component, "Success: after (on). The lines are green.");
    await press("Show the success");

    await caption(browser, component, "Mask: before (off). The digits can be read.");
    await press("Hide the characters");
    await expect.poll(() => cell.getAttribute("type")).toBe("password");
    await caption(browser, component, "Mask: after (on). Dots stand for the digits.");
    await press("Hide the characters");

    await caption(browser, component, "Filled: before (off). The cells are white.");
    const surface = await styleOf("background-color");
    await press("Fill the cells");
    await expect.poll(() => styleOf("background-color")).not.toBe(surface);
    await caption(browser, component, "Filled: after (on). The cells are grey with no shadow.");
    await press("Fill the cells");

    await caption(browser, component, "Size: before (sm), 40 pixels high.");
    expect(await styleOf("height")).toBe("40px");
    await press("Enlarge the cells");
    await expect.poll(() => styleOf("height")).toBe("54px");
    await caption(browser, component, "Size: after (lg), 54 pixels high.");
    await press("Enlarge the cells");

    await caption(browser, component, "Gap: before (xs).");
    const step = (await leftOf(1)) - (await leftOf(0));
    await press("Widen the gaps");
    await expect.poll(async () => (await leftOf(1)) - (await leftOf(0))).toBeGreaterThan(step);
    await caption(browser, component, "Gap: after (lg). The cells stand further apart.");
    await press("Widen the gaps");

    await caption(browser, component, "Focus: before. A digit moves the focus on.");
    await press("Keep the focus still");
    await live.nth(2).click();
    await page.keyboard.type("3");
    await expect.poll(shown).toEqual(["1", "2", "3", "", "", ""]);
    expect(await focused()).toBe(2);
    await caption(browser, component, "Focus: after. The 3 is in, and the focus stays on it.");
  });

  test("the first code comes from the server and is sent with the form, the label focuses the first cell, and a reset leaves the code", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, pinInputSectionId, component);
    const page = playwrightPage(hydrated);
    const { section, voucher, shownVoucher, focusedVoucher, told, press } = driveOf(page);

    await caption(browser, component, "Form: before. The first two characters are given.");
    expect(await shownVoucher()).toEqual(["A", "7", "", ""]);
    await section.getByText(pinInputNames.form, { exact: true }).click();
    await expect.poll(focusedVoucher).toBe(0);
    await voucher.nth(2).click();
    await page.keyboard.type("k9", { delay: 250 });
    await expect.poll(shownVoucher).toEqual(["A", "7", "k", "9"]);
    await press("Send the voucher");
    await expect.poll(() => told("Sent")).toBe("A7k9");
    await caption(browser, component, "Form: after. A7k9 was sent as one value.");
    await press("Reset the form");
    await press("Send the voucher");
    await expect.poll(() => told("Sent")).toBe("A7k9");
    expect(await shownVoucher()).toEqual(["A", "7", "k", "9"]);
    await caption(browser, component, "Reset: the code stays in the cells and in the form.");
  });

  test("a code typed before the page's script runs is kept, no cell of the server is replaced, and a button after the cells responds", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const { live, shown, shownVoucher, focused, told, press } = driveOf(page);
    const { run, stop } = await withTheScriptHeldBack(page);
    expect(
      await live.evaluateAll((inputs) => inputs.map((input) => input.getAttribute("aria-label"))),
    ).toEqual(Array.from({ length: 6 }, (_, index) => digitName(index)));
    expect(await shownVoucher()).toEqual(["A", "7", "", ""]);
    const server = await live.elementHandles();
    await live.first().click();
    await page.keyboard.type("5");
    await live.nth(1).click();
    await page.keyboard.type("6");
    await run();
    await expect.poll(shown).toEqual(["5", "6", "", "", "", ""]);
    await expect.poll(() => told("Every change")).toBe("56");
    expect(await focused(), "the focus").toBe(2);
    expect(
      await Promise.all(server.map((cell) => cell.evaluate((element) => element.isConnected))),
    ).toEqual(server.map(() => true));
    await press("Enlarge the cells");
    await expect
      .poll(() => live.first().evaluate((element) => getComputedStyle(element).height))
      .toBe("54px");
    await stop();
    await focusOn(browser, pinInputSectionId, component);
    await caption(browser, component, "56 was typed before the script ran. It is still there.");
  });

  test("a code typed in one cell before the page's script runs is told once and leaves the focus where the user went on", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const { live, voucher, shown, shownVoucher, focusedVoucher, told } = driveOf(page);
    const { run, stop } = await withTheScriptHeldBack(page);
    await live.first().click();
    await page.keyboard.type("12");
    await voucher.nth(2).click();
    await run();
    await expect.poll(shown).toEqual(["1", "2", "", "", "", ""]);
    await expect.poll(() => told("Every change")).toBe("12");
    expect(await focusedVoucher(), "the focus stays in the other field").toBe(2);
    expect(await shownVoucher()).toEqual(["A", "7", "", ""]);
    await stop();
    await focusOn(browser, pinInputSectionId, component);
    await caption(browser, component, "12 was typed in one cell before the script ran.");
  });

  test("a code typed in one cell before the page's script runs leaves a refused character out", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const { live, shown, focused, told } = driveOf(page);
    const { run, stop } = await withTheScriptHeldBack(page);
    await live.first().click();
    await page.keyboard.type("123a");
    await run();
    await expect.poll(shown).toEqual(["1", "2", "3", "", "", ""]);
    await expect.poll(() => told("Every change")).toBe("123");
    expect(await focused(), "the cell after the last character").toBe(3);
    await stop();
    await focusOn(browser, pinInputSectionId, component);
    await caption(browser, component, "123a was typed in one cell before the script ran.");
  });

  for (const [index, cells] of [
    ["9", "7", "", ""],
    ["A", "9", "", ""],
  ].entries()) {
    test(`a character typed beside the server's in cell ${index + 1} before the page's script runs replaces that one alone`, async ({
      browser,
      hydrated,
    }) => {
      const page = playwrightPage(hydrated);
      const { voucher, shownVoucher, told, press } = driveOf(page);
      const code = cells.join("");
      const { run, stop } = await withTheScriptHeldBack(page);
      await voucher.nth(index).click();
      await page.keyboard.press("End");
      await page.keyboard.type("9");
      await run();
      await expect.poll(shownVoucher).toEqual(cells);
      await expect.poll(() => told("Every change")).toBe(code);
      await press("Send the voucher");
      await expect.poll(() => told("Sent")).toBe(code);
      await stop();
      await focusOn(browser, pinInputSectionId, component);
      await caption(
        browser,
        component,
        `A 9 was typed in cell ${index + 1} before the script ran.`,
      );
    });
  }
});
