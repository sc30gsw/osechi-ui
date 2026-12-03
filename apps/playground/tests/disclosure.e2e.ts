import { type Browser, describe } from "@e2e-dev/web";
import { expect, type Locator } from "e2e";
import { paletteToken, primaryPalette } from "../../../packages/core/src/color-table.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import { styleThroughTheNumber } from "#/tests/support/targets.ts";

const toggle = { text: "Toggle" } as const;
const inner = { text: "Inner" } as const;
const styled = { text: "Styled parts" } as const;

function detailsOpen(browser: Browser, summaryText: string): Promise<boolean> {
  return browser
    .locator(`xpath=//details[@open][summary[.="${summaryText}"]]`)
    .count()
    .then((count) => count === 1);
}

async function expectClosed(
  browser: Browser,
  summaryText: string,
  content: Locator,
  background: () => Promise<string>,
  expectedSurface: string,
): Promise<void> {
  await expect.poll(() => detailsOpen(browser, summaryText)).toBe(false);
  expect(await background()).toBe(expectedSurface);
  await expect(content).toBeHidden();
}

describe("a disclosure in a freshly hydrated page", { tags: ["ported"] }, () => {
  test("starts closed, opens on a click of its summary and closes on the next click", async ({
    browser,
    expected,
    screen,
    styleOf,
  }) => {
    const summary = located(screen, toggle);
    const content = screen.getByText(/^Hidden content/);

    await expectClosed(
      browser,
      "Toggle",
      content,
      () => styleOf(toggle, "background-color"),
      expected("--solix-color-surface"),
    );

    await summary.click();
    await expect.poll(() => detailsOpen(browser, "Toggle")).toBe(true);
    expect(await styleOf(toggle, "background-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );
    expect(await styleOf(toggle, "color")).toBe(expected(paletteToken(primaryPalette, "contrast")));
    await expect(content).toBeVisible();
    expect(await styleThroughTheNumber(browser, content, "border-left-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );

    await summary.click();
    await expectClosed(
      browser,
      "Toggle",
      content,
      () => styleOf(toggle, "background-color"),
      expected("--solix-color-surface"),
    );
  });

  test("opens on Enter and closes on Space while its summary has focus", async ({
    browser,
    expected,
    screen,
    styleOf,
  }) => {
    const summary = located(screen, toggle);
    const content = screen.getByText(/^Hidden content/);

    await expectClosed(
      browser,
      "Toggle",
      content,
      () => styleOf(toggle, "background-color"),
      expected("--solix-color-surface"),
    );

    await summary.focus();
    await browser.keyboard.press("Enter");
    await expect.poll(() => detailsOpen(browser, "Toggle")).toBe(true);
    expect(await styleOf(toggle, "background-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );
    expect(await styleOf(toggle, "color")).toBe(expected(paletteToken(primaryPalette, "contrast")));
    await expect(content).toBeVisible();
    expect(await styleThroughTheNumber(browser, content, "border-left-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );

    await browser.keyboard.press("Space");
    await expectClosed(
      browser,
      "Toggle",
      content,
      () => styleOf(toggle, "background-color"),
      expected("--solix-color-surface"),
    );
  });

  test("keeps a closed disclosure inside an open one looking closed", async ({
    browser,
    expected,
    screen,
    styleOf,
  }) => {
    const outer = located(screen, toggle);
    const innerSummary = located(screen, inner);
    const content = screen.getByText(/^Hidden content/);

    await outer.click();
    await expect.poll(() => detailsOpen(browser, "Toggle")).toBe(true);
    expect(await styleOf(toggle, "background-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );
    expect(await styleOf(toggle, "color")).toBe(expected(paletteToken(primaryPalette, "contrast")));
    await expect(content).toBeVisible();
    expect(await styleThroughTheNumber(browser, content, "border-left-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );
    expect(await styleOf(inner, "background-color")).toBe(expected("--solix-color-surface"));
    expect(await styleOf(inner, "color")).toBe(expected("--solix-color-text"));

    await innerSummary.click();
    await expect
      .poll(() => styleOf(inner, "background-color"))
      .toBe(expected(paletteToken(primaryPalette, "6")));
    expect(await styleOf(toggle, "background-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );
  });

  test("styles on a part beats the library's style and the consumer's class on that part, closed and open", async ({
    browser,
    expected,
    screen,
    styleOf,
  }) => {
    const summary = located(screen, styled);
    const content = screen.getByText("Content of the styled parts");

    expect(await styleOf(styled, "background-color")).toBe(expected("partBackground"));
    expect(await styleOf(styled, "color")).toBe(expected("partText"));
    expect(await styleOf(styled, "outline-style")).toBe("solid");
    expect(await styleOf(styled, "cursor")).toBe("pointer");

    await summary.click();
    await expect.poll(() => detailsOpen(browser, "Styled parts")).toBe(true);
    await expect(content).toBeVisible();
    expect(await styleOf(styled, "background-color")).toBe(expected("partBackground"));
    expect(await styleOf(styled, "color")).toBe(expected("partText"));
  });
});
