import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/MaskSection.tsx"));

const sectionId = "mask";

async function composeText(
  browser: Browser,
  steps: readonly string[],
  whileComposing: () => unknown,
) {
  const page = playwrightPage(browser);
  const committed = steps.at(-1) ?? "";
  if (browser.name !== "chromium") {
    await page.keyboard.insertText(committed);
    return;
  }
  const session = await page.context().newCDPSession(page);
  for (const text of steps) {
    await session.send("Input.imeSetComposition", {
      text,
      selectionStart: text.length,
      selectionEnd: text.length,
    });
  }
  await whileComposing();
  await session.send("Input.insertText", { text: committed });
  await session.detach();
}

function caretOf(field: { evaluate: (read: (input: HTMLInputElement) => unknown) => unknown }) {
  return field.evaluate((input) => [input.selectionStart, input.selectionEnd]);
}

const cardNumbers = [
  ["Visa", "4222222222222", "4222 2222 2222 2"],
  ["Visa", "4111111111111111", "4111 1111 1111 1111 "],
  ["Visa", "4000000000000000006", "4000 0000 0000 0000 006"],
  ["Mastercard", "5555555555554444", "5555 5555 5555 4444"],
  ["Mastercard", "2223003122003222", "2223 0031 2200 3222"],
  ["JCB", "353011133330000", "3530 1113 3330 000"],
  ["JCB", "3530111333300000", "3530 1113 3330 0000 "],
  ["JCB", "35301113333000000", "3530 1113 3330 0000 0"],
  ["JCB", "353011133330000000", "3530 1113 3330 0000 00"],
  ["JCB", "3530111333300000000", "3530 1113 3330 0000 000"],
  ["American Express", "378282246310005", "3782 822463 10005"],
  ["American Express", "343434343434343", "3434 343434 34343"],
  ["Diners Club", "30569309025904", "3056 930902 5904"],
  ["Diners Club", "36227206271667", "3622 720627 1667"],
  ["Diners Club", "3056930009020004", "3056 9300 0902 0004"],
  ["UnionPay", "6200000000000005", "6200 0000 0000 0005"],
  ["UnionPay", "6205500000000000004", "6205 5000 0000 0000 004"],
] as const;

describe("the masked fields on a freshly hydrated page", () => {
  test("keys fill the mask, Backspace and the arrows step over a literal, and undo brings a digit back", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const phone = section.getByLabel("Phone", { exact: true });
    const raw = section.getByTestId("mask-phone-raw");
    const call = section.getByTestId("mask-phone-call");

    await caption(browser, name, "Before: the field is empty and shows no mask.");
    await phone.click();
    await expect.poll(() => phone.inputValue()).toBe("___-____-____");
    await expect.poll(() => caretOf(phone)).toEqual([0, 0]);
    await caption(browser, name, "After a click: the empty slots show, the caret is in the first.");
    await page.keyboard.type("0901x", { delay: 60 });
    await expect.poll(() => phone.inputValue()).toBe("090-1___-____");
    await expect.poll(() => raw.textContent()).toBe("0901");
    await caption(browser, name, "After 0901x: the hyphen came by itself and x changed nothing.");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    expect(await caretOf(phone)).toEqual([3, 3]);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Backspace");
    await expect.poll(() => phone.inputValue()).toBe("091-____-____");
    expect(await caretOf(phone)).toEqual([2, 2]);
    await caption(browser, name, "After Backspace behind the hyphen: the digit before it is gone.");
    await page.keyboard.press("Control+z");
    await expect.poll(() => phone.inputValue()).toBe("090-1___-____");
    await caption(browser, name, "After Ctrl and Z: the digit is back.");
    await phone.evaluate((input: HTMLInputElement) => input.setSelectionRange(5, 5));
    await page.keyboard.type("2345678", { delay: 60 });
    await expect.poll(() => call.textContent()).toBe("onComplete 09012345678");
    await caption(browser, name, "After the last digit: the value is complete and onComplete ran.");
    await section.getByRole("button", { name: "Clear phone", exact: true }).click();
    await expect.poll(() => raw.textContent()).toBe("empty");
    await caption(browser, name, "After Clear phone: the field and the raw value are empty.");
    expect(await call.textContent()).toBe("onChangeRaw empty");
    await section.getByRole("button", { name: "Use saved phone", exact: true }).click();
    await expect.poll(() => phone.inputValue()).toBe("090-1234-5678");
    expect([await raw.textContent(), await call.textContent()]).toEqual([
      "09012345678",
      "onChangeRaw empty",
    ]);
    await caption(browser, name, "After Use saved phone: the number is in, and no callback ran.");
  });

  test("a key goes to the next slot that takes it, and the slots passed over are filled later", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const code = section.getByLabel("Locker code", { exact: true });
    const raw = section.getByTestId("mask-code-raw");

    await code.click();
    await expect.poll(() => code.inputValue()).toBe("");
    await caption(browser, name, "Before: two letters and two digits are missing.");
    await page.keyboard.press("7");
    await expect.poll(() => code.inputValue()).toBe("__-7_");
    expect([await raw.textContent(), await caretOf(code)]).toEqual(["7", [4, 4]]);
    await caption(browser, name, "After 7: it stands in the first slot for a digit.");
    await page.keyboard.press("Home");
    await page.keyboard.type("ab", { delay: 60 });
    await expect.poll(() => code.inputValue()).toBe("ab-7_");
    await caption(browser, name, "After Home, a and b: the letters are in their slots.");
    await code.blur();
    await expect.poll(() => code.inputValue()).toBe("ab-7");
    await code.focus();
    await expect.poll(() => code.inputValue()).toBe("ab-7_");
    await caption(browser, name, "After it is left and entered again: the empty slot shows.");
  });

  test("a real copy and paste fills the field, literals and all, and a selection is replaced", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const phone = section.getByLabel("Phone", { exact: true });
    const source = section.getByLabel("Phone checked by the browser", { exact: true });

    await source.fill("080-9999-0000");
    await source.press("ControlOrMeta+a");
    await source.press("ControlOrMeta+c");
    await caption(browser, name, "Before: 080-9999-0000 is copied from the other field.");
    await phone.focus();
    await page.keyboard.press("ControlOrMeta+v");
    await expect.poll(() => phone.inputValue()).toBe("080-9999-0000");
    await expect
      .poll(() => section.getByTestId("mask-phone-raw").textContent())
      .toBe("08099990000");
    await caption(browser, name, "After a paste: the raw value has the digits only.");
    await phone.evaluate((input: HTMLInputElement) => input.setSelectionRange(4, 8));
    await page.keyboard.press("ControlOrMeta+x");
    await expect.poll(() => phone.inputValue()).toBe("080-0000-____");
    expect(await caretOf(phone)).toEqual([4, 4]);
    await caption(
      browser,
      name,
      "After cutting 9999: the rest moves up and the caret stays there.",
    );
  });

  test("full-width digits from an input method are left alone while they compose, and become plain digits after", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const phone = section.getByLabel("Phone", { exact: true });

    await phone.focus();
    await caption(browser, name, "Before: a Japanese input method is about to write.");
    await composeText(browser, ["０", "０９", "０９０"], async () => {
      expect(await phone.inputValue()).toBe("０９０___-____-____");
      await caption(browser, name, "While it composes: the full-width digits stay as they are.");
    });
    await expect.poll(() => phone.inputValue()).toBe("090-____-____");
    await page.keyboard.type("1");
    await expect.poll(() => phone.inputValue()).toBe("090-1___-____");
    await caption(browser, name, "After it ends: plain digits in the mask, and 1 follows them.");
  });

  test("the card number is grouped as its brand writes it, digit by digit, for each brand and length", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const card = section.getByLabel("Card number", { exact: true });
    const brand = section.getByTestId("mask-card");

    await card.click();
    await caption(browser, name, "Before: an empty card number.");
    for (const [type, number, shown] of cardNumbers) {
      for (const [index, digit] of number.split("").entries()) {
        await page.keyboard.press(digit);
        const typed = await card.inputValue();
        expect(typed.replaceAll(" ", "")).toBe(number.slice(0, index + 1));
        expect(await caretOf(card)).toEqual([typed.length, typed.length]);
      }
      await expect.poll(() => brand.textContent()).toBe(`${type}, complete`);
      await card.blur();
      await expect.poll(() => card.inputValue()).toBe(shown);
      await caption(browser, name, `After ${number}: ${type}, ${shown}.`);
      await card.focus();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.press("Backspace");
      await expect.poll(() => brand.textContent()).toBe("Unknown brand, not complete");
    }
  });

  test("a card number is grouped again when its brand or length changes, with Backspace, undo and a paste", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const card = section.getByLabel("Card number", { exact: true });
    const brand = section.getByTestId("mask-card");
    const source = section.getByLabel("Phone checked by the browser", { exact: true });
    const pasteOver = async (text: string) => {
      await source.fill(text);
      await source.press("ControlOrMeta+a");
      await source.press("ControlOrMeta+c");
      await card.focus();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.press("ControlOrMeta+v");
    };

    await card.click();
    await page.keyboard.type("30569300090200", { delay: 40 });
    await expect.poll(() => card.inputValue()).toBe("3056 930009 0200");
    await caption(browser, name, "Before: 14 digits of a Diners Club card, in 4, 6 and 4.");
    await page.keyboard.press("0");
    await expect.poll(() => card.inputValue()).toBe("3056 9300 0902 000");
    expect(await caretOf(card)).toEqual([18, 18]);
    await caption(browser, name, "After the 15th digit: groups of four, no digit lost.");
    await page.keyboard.press("Backspace");
    await expect.poll(() => card.inputValue()).toBe("3056 930009 0200");
    expect(await caretOf(card)).toEqual([16, 16]);
    await caption(browser, name, "After Backspace: 4, 6 and 4 again.");
    await page.keyboard.press("Control+z");
    await expect.poll(() => card.inputValue()).toBe("3056 9300 0902 000");
    for (let digit = 0; digit < 14; digit += 1) await page.keyboard.press("Backspace");
    await page.keyboard.type("78282246310005", { delay: 40 });
    await expect.poll(() => card.inputValue()).toBe("3782 822463 10005");
    await expect.poll(() => brand.textContent()).toBe("American Express, complete");
    await caption(browser, name, "After deleting back to 3 and typing on: American Express.");

    for (const [type, number, shown] of cardNumbers) {
      await pasteOver(number);
      await expect.poll(() => brand.textContent()).toBe(`${type}, complete`);
      await card.blur();
      expect(await card.inputValue()).toBe(shown);
    }
    await pasteOver("3056-9300-0902-0004");
    await expect.poll(() => card.inputValue()).toBe("3056 9300 0902 0004");
    await caption(browser, name, "After a paste over another brand: all 16 digits are there.");
  });

  test("an unfinished date stays without autoClear and is cleared with it", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const card = section.getByLabel("Card number", { exact: true });
    const date = section.getByLabel("Date", { exact: true });

    await date.click();
    await page.keyboard.type("202612");
    await expect.poll(() => date.inputValue()).toBe("2026/12/DD");
    await caption(browser, name, "Before: 2026/12 is typed, the day is missing.");
    await card.focus();
    await expect.poll(() => date.inputValue()).toBe("2026/12/");
    await caption(browser, name, "After leaving 2026/12: without autoClear the date stays.");
    await section.getByLabel("autoClear", { exact: true }).check();
    await date.focus();
    await card.focus();
    await expect.poll(() => date.inputValue()).toBe("");
    await caption(
      browser,
      name,
      "After leaving it with autoClear: the unfinished date is cleared.",
    );
  });

  test("a focused field that leaves the page and comes back shows its text without the empty slots", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const date = section.getByLabel("Date", { exact: true });
    const row = await date.evaluateHandle((input: HTMLInputElement) => ({
      row: input.closest("p"),
      after: input.closest("p")?.nextSibling ?? null,
      group: input.closest("p")?.parentElement,
    }));

    await date.click();
    await page.keyboard.type("202612");
    await expect.poll(() => date.inputValue()).toBe("2026/12/DD");
    await caption(browser, name, "Before: 2026/12 is typed, and DD marks the empty slots.");
    await row.evaluate(({ row }) => row?.remove());
    await caption(browser, name, "The page takes the row of the focused field out.");
    await row.evaluate(({ row, after, group }) => {
      if (row) group?.insertBefore(row, after);
    });
    await expect.poll(() => date.inputValue()).toBe("2026/12/");
    await caption(browser, name, "After it comes back: 2026/12/ with no DD, and no focus.");
    await date.focus();
    await expect.poll(() => date.inputValue()).toBe("2026/12/DD");
    await caption(browser, name, "After a focus: DD marks the empty slots again.");
  });

  test("the functions write, read and check a saved number, and give the pattern the browser checks", async ({
    browser,
    hydrated,
  }) => {
    const name = "formatMask, unformatMask, isMaskComplete, generatePattern";
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const checked = section.getByLabel("Phone checked by the browser", { exact: true });
    const matches = () =>
      checked.evaluate((input: HTMLInputElement) => !input.validity.patternMismatch);

    expect(await section.getByRole("listitem").allTextContents()).toEqual([
      "09012345678 is shown as 090-1234-5678, reads back as 09012345678, and is complete",
      "080123 is shown as 080-123, reads back as 080123, and is not complete",
    ]);
    await caption(browser, name, "Two saved numbers: one complete, one not.");
    await checked.fill("090-1234");
    expect(await matches()).toBe(false);
    await caption(browser, name, "Before: 090-1234 does not match the pattern.");
    await checked.fill("090-1234-5678");
    expect(await matches()).toBe(true);
    await caption(browser, name, "After 090-1234-5678: the browser accepts it.");
  });
});
