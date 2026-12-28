import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CodeSection.tsx"));

describe("Code in a freshly hydrated page", () => {
  test("a command sits in a sentence, a block keeps its lines and scrolls with the keyboard, and color changes the background", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "code", "Code");
    const page = playwrightPage(hydrated);
    const section = inSection(page, "code");
    const code = section.getByTestId("code-live");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const look = () =>
      code.evaluate((root) => {
        const style = getComputedStyle(root);
        return {
          element: root.localName,
          display: style.display,
          dir: root.getAttribute("dir"),
          text: root.textContent,
          background: style.backgroundColor,
          color: style.color,
        };
      });

    await caption(
      browser,
      "Code",
      "Block: before (off). The command sits inside the sentence, on a grey background.",
    );
    const inline = await look();
    expect(inline).toMatchObject({
      element: "code",
      display: "inline",
      dir: "ltr",
      text: "npm install @osechi/core",
    });
    await toggle("Block");
    await caption(
      browser,
      "Code",
      "Block: after (on). Five lines of code keep their breaks and spaces in a box of their own.",
    );
    const block = await look();
    expect(block).toMatchObject({ element: "pre", display: "block", dir: "ltr" });
    expect(block.text).toContain("{\n  return <Button>");
    expect(block.background).toBe(inline.background);

    await caption(browser, "Code", "Long line: before (off). Every line fits in the box.");
    const scrolled = () => code.evaluate((root) => root.scrollLeft);
    const hidden = () => code.evaluate((root) => root.scrollWidth - root.clientWidth);
    expect(await hidden()).toBe(0);
    await toggle("Long line");
    await caption(
      browser,
      "Code",
      "Long line: after (on). The line is cut at the edge of the box, which can scroll.",
    );
    expect(await hidden()).toBeGreaterThan(0);
    expect(await scrolled()).toBe(0);
    await code.focus();
    for (let press = 0; press < 5; press += 1) await page.keyboard.press("ArrowRight");
    await expect.poll(scrolled).toBeGreaterThan(0);
    await caption(
      browser,
      "Code",
      "Long line: after five presses of the right arrow key. The box has scrolled to later words.",
    );
    await toggle("Long line");

    await caption(browser, "Code", "Teal: before (off). The background is grey.");
    expect((await look()).background).toBe(inline.background);
    await toggle("Teal");
    await caption(
      browser,
      "Code",
      "Teal: after (on). The background is a light teal, and the text keeps its colour.",
    );
    const teal = await look();
    expect(teal.background).not.toBe(inline.background);
    expect(teal.color).toBe(inline.color);

    await caption(
      browser,
      "Code",
      "Violet with white text: before (off). The text is dark on light teal.",
    );
    await toggle("Violet with white text");
    await caption(
      browser,
      "Code",
      "Violet with white text: after (on). color sets the background and c the text.",
    );
    const violet = await look();
    expect(violet.background).not.toBe(teal.background);
    expect(violet.color).not.toBe(inline.color);
  });

  test("a block from the server keeps the blank line its text starts with", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "code", "Code");
    const block = inSection(playwrightPage(hydrated), "code").getByTestId(
      "code-after-a-blank-line",
    );
    await caption(
      browser,
      "Code",
      "The second box holds a command after a blank line. The page came from the server, and the blank line is there.",
    );
    expect(await block.evaluate((root) => root.textContent)).toBe("\nnpm install @osechi/core");
  });

  test("a block from the server that holds only a line break takes a new text", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "code", "Code");
    const section = inSection(playwrightPage(hydrated), "code");
    const block = section.getByTestId("code-preview");
    const text = () => block.evaluate((root) => root.textContent);
    await caption(browser, "Code", "Preview: before (off). The third box holds only a line break.");
    await section.getByRole("button", { name: "Preview", exact: true }).click();
    await expect.poll(text).toBe("npm install @osechi/core");
    await caption(browser, "Code", "Preview: after (on). The third box shows the new text.");
  });
});
