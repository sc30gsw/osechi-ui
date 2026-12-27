import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { notesLimit, textareaNames, textareaSectionId } from "#/src/sections/textarea-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizeOf, toHundredths } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/TextareaSection.tsx"));

const component = "Textarea";

const lines = (count: number) =>
  Array.from({ length: count }, (_, at) => `Line ${at + 1}`).join("\n");

describe("the textareas of the playground", () => {
  test("keep their height without autosize, and with it follow the text between their least and greatest rows", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, textareaSectionId, component);
    const section = inSection(playwrightPage(hydrated), textareaSectionId);
    const named = (name: string) => section.getByRole("textbox", { name, exact: true });
    const heightOf = async (name: string) => (await sizeOf(named(name))).height;
    const hidesText = (name: string) =>
      named(name).evaluate((node) => node.scrollHeight > node.clientHeight + 1);
    const typeInto = async (name: string, text: string) => {
      await named(name).click();
      await named(name).pressSequentially(text, { delay: 40 });
    };

    const { fixed, autosize, bounded } = textareaNames;
    await caption(browser, component, "Before: autosize is off. Four lines are typed.");
    const before = await heightOf(fixed);
    await typeInto(fixed, lines(4));
    await caption(browser, component, "After: the height is the same, and the text scrolls.");
    expect(await heightOf(fixed)).toBe(before);
    expect(await hidesText(fixed)).toBe(true);

    await caption(browser, component, "Before: autosize is on and the field is one row high.");
    const one = await heightOf(autosize);
    await typeInto(autosize, lines(4));
    await caption(browser, component, "After: the field grew to show all four lines.");
    expect(await heightOf(autosize)).toBeGreaterThan(one * 2);
    expect(await hidesText(autosize)).toBe(false);

    await caption(browser, component, "Before: minRows is 2, so the empty field shows two rows.");
    const two = await heightOf(bounded);
    expect(two).toBeGreaterThan(one);
    await typeInto(bounded, lines(6));
    await caption(browser, component, "After: six lines stop at maxRows, 4, and the rest scrolls.");
    expect(await heightOf(bounded)).toBeLessThan((await heightOf(autosize)) + 1);
    expect(await hidesText(bounded)).toBe(true);

    await section.getByRole("button", { name: "Clear the textareas", exact: true }).click();
    await caption(browser, component, "After a form reset, each field has its first height again.");
    expect(await heightOf(autosize)).toBe(one);
    expect(await heightOf(bounded)).toBe(two);
  });

  test("shows the count of the characters inside the border, and is dragged to another height only with resize", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, textareaSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, textareaSectionId);
    const named = (name: string) => section.getByRole("textbox", { name, exact: true });
    const boxOf = async (name: string) => {
      const box = await named(name).boundingBox();
      if (box === null) throw new Error(`${name} is not on the page.`);
      return box;
    };
    const drag = async (name: string) => {
      await named(name).evaluate((node) => node.scrollIntoView({ block: "center" }));
      const before = await sizeOf(named(name));
      const { x, y, width, height } = await boxOf(name);
      const seen = await page.evaluate(() => window.innerHeight);
      expect(y + height + 55, "the drag ends inside the viewport").toBeLessThan(seen);
      await page.mouse.move(x + width - 5, y + height - 5);
      await page.mouse.down();
      await page.mouse.move(x + width - 5, y + height + 55, { steps: 10 });
      await page.mouse.up();
      return toHundredths((await sizeOf(named(name))).height - before.height);
    };

    const { counted, fixed, resizable } = textareaNames;
    await caption(browser, component, "Before: the bottom section shows no characters used.");
    const count = section.getByText(`0/${notesLimit}`, { exact: true });
    expect(await count.count()).toBe(1);
    await named(counted).pressSequentially("Hello", { delay: 80 });
    await caption(browser, component, "After: it counts five, inside the border under the text.");
    const section5 = await section.getByText(`5/${notesLimit}`, { exact: true }).boundingBox();
    const field = await boxOf(counted);
    expect((section5?.y ?? 0) + (section5?.height ?? 0)).toBeLessThan(field.y + field.height);

    await caption(browser, component, "Before: resize is not given. The corner is dragged down.");
    expect(await drag(fixed)).toBe(0);
    await caption(browser, component, "Then the corner of the field with resize is dragged down.");
    const plain = await section.evaluate((node) => {
      const field = document.createElement("textarea");
      field.setAttribute("aria-label", "Plain");
      field.style.cssText = "display:block;resize:vertical;margin-bottom:50vh";
      node.append(field);
      return "Plain";
    });
    const dragged = await drag(resizable);
    expect(dragged).toBe(await drag(plain));
    if (browser.name !== "webkit") expect(dragged).toBeGreaterThan(40);
    await caption(browser, component, "After: only the field with resize is higher.");
  });
});
