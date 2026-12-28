import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/PillSection.tsx"));

const component = "Pill";

describe("Pills that can be removed", () => {
  test("a group kept on one line cuts the texts of its pills, and each button still removes its pill", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pill", component);
    const section = inSection(playwrightPage(hydrated), "pill");
    const group = section.getByTestId("pills");
    const rows = () =>
      group.evaluate(
        (root) => new Set([...root.children].map((pill) => pill.getBoundingClientRect().top)).size,
      );

    const cut = () =>
      group.evaluate((root) =>
        [...root.children]
          .map((pill) => pill.firstElementChild)
          .filter((label) => label !== null && label.scrollWidth > label.clientWidth)
          .map((label) => label?.textContent),
      );

    await caption(browser, component, "Keep it on one line: before (off). The pills wrap.");
    expect(await rows()).toBe(2);
    await section.getByRole("checkbox", { name: "Keep it on one line", exact: true }).click();
    await caption(browser, component, "Keep it on one line: after (on). The texts are cut.");
    expect(await rows()).toBe(1);
    expect(await cut()).toContain("Green tea");
    await section.getByRole("button", { name: "Remove Seaweed", exact: true }).click();
    await caption(browser, component, "Seaweed is removed. The others take its room.");
    expect(
      await group.evaluate((root) => [...root.children].map((pill) => pill.textContent)),
    ).toEqual(["In the box", "Green tea", "Rice cakes"]);
  });

  test("a remove button takes its pill away, by pointer and by keyboard, and a disabled group shows no remove button", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pill", component);
    const section = inSection(playwrightPage(hydrated), "pill");
    const group = section.getByTestId("pills");
    const shown = () =>
      group.evaluate((root) => [...root.children].map((pill) => pill.textContent));
    const remove = (item: string) =>
      section.getByRole("button", { name: `Remove ${item}`, exact: true });

    await caption(browser, component, "Before: one plain pill and three that can be removed.");
    expect(await shown()).toEqual(["In the box", "Green tea", "Rice cakes", "Seaweed"]);

    const colourOf = (item: string) =>
      group
        .getByText(item, { exact: true })
        .evaluate((label) => getComputedStyle(label.parentElement ?? label).backgroundColor);
    const atRest = await colourOf("Rice cakes");
    await remove("Rice cakes").hover();
    await caption(browser, component, "Hover: the pill of Rice cakes is a darker grey.");
    await expect.poll(() => colourOf("Rice cakes")).not.toBe(atRest);
    expect(await colourOf("Seaweed")).toBe(atRest);

    await remove("Rice cakes").click();
    await caption(browser, component, "After: the button of Rice cakes is pressed. It is gone.");
    expect(await shown()).toEqual(["In the box", "Green tea", "Seaweed"]);

    await section.getByRole("checkbox", { name: "Lock the box", exact: true }).press("Shift+Tab");
    await caption(browser, component, "By keyboard, before: Shift+Tab stops on Seaweed's button.");
    expect(await remove("Seaweed").evaluate((button) => button.matches(":focus"))).toBe(true);
    await remove("Seaweed").press("Shift+Tab");
    expect(await remove("Green tea").evaluate((button) => button.matches(":focus"))).toBe(true);
    await remove("Green tea").press("Enter");
    await caption(
      browser,
      component,
      "By keyboard, after: Enter on Green tea's button removes it.",
    );
    expect(await shown()).toEqual(["In the box", "Seaweed"]);

    await section.getByRole("checkbox", { name: "Lock the box", exact: true }).click();
    await caption(browser, component, "Lock the box: every pill is dimmed, with no remove button.");
    expect(await remove("Seaweed").count()).toBe(0);
    expect(await shown()).toEqual(["In the box", "Seaweed"]);

    await section.getByRole("checkbox", { name: "Lock the box", exact: true }).click();
    await section.getByRole("button", { name: "Put everything back", exact: true }).click();
    await caption(browser, component, "Unlocked, and everything is back.");
    expect(await remove("Seaweed").count()).toBe(1);
    expect(await shown()).toEqual(["In the box", "Green tea", "Rice cakes", "Seaweed"]);
  });
});
