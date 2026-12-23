import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";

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

  test("the card number takes another mask by its first digits, and an unfinished date is cleared with autoClear", async ({
    browser,
    hydrated,
  }) => {
    const name = "createMask";
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const card = section.getByLabel("Card number", { exact: true });
    const date = section.getByLabel("Date", { exact: true });

    await card.click();
    await expect.poll(() => card.inputValue()).toBe("____ ____ ____ ____");
    await caption(browser, name, "Before: four groups of four.");
    await page.keyboard.type("371234567890123", { delay: 40 });
    await expect.poll(() => card.inputValue()).toBe("3712 345678 90123");
    await caption(browser, name, "After digits that start with 37: groups of four, six and five.");
    await date.click();
    await page.keyboard.type("202612");
    await expect.poll(() => date.inputValue()).toBe("2026/12/DD");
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
