import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ButtonGroupsSection.tsx"));

const component = "Button.Group and IconButton.Group";

describe("Button groups in a freshly hydrated page", () => {
  test("the buttons of a group count up and down and stop at the ends of the range", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "button-groups", component);
    const section = inSection(playwrightPage(hydrated), "button-groups");
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const guests = section.getByRole("status", { name: "Number of guests", exact: true });
    const nights = section.getByRole("status", { name: "Number of nights", exact: true });

    await caption(browser, component, "Before a press: 2 guests and 3 nights.");
    await press("More");
    await expect.poll(() => guests.textContent()).toBe("3");
    await press("One night more");
    await expect.poll(() => nights.textContent()).toBe("4");
    await caption(browser, component, "After a press on More and on +: 3 guests and 4 nights.");
    for (let presses = 0; presses < 4; presses += 1) await press("Fewer");
    await expect.poll(() => guests.textContent()).toBe("0");
    await caption(browser, component, "After four presses on Fewer: 0 guests, not −1.");
    for (let presses = 0; presses < 9; presses += 1) await press("More");
    await expect.poll(() => guests.textContent()).toBe("8");
    await caption(browser, component, "After nine presses on More: 8 guests, not 9.");
  });

  test("each setting changes both groups", async ({ browser, hydrated }) => {
    await focusOn(browser, "button-groups", component);
    const section = inSection(playwrightPage(hydrated), "button-groups");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const looks = () =>
      Promise.all(
        ["Guests", "Nights"].map((name) =>
          section.getByRole("group", { name, exact: true }).evaluate((group) => {
            const kids = [...group.children];
            const boxes = kids.map((kid) => kid.getBoundingClientRect());
            const [first] = kids;
            if (first === undefined) throw new Error("The group is empty.");
            return {
              rows: new Set(boxes.map(({ top }) => Math.round(top))).size,
              widths: new Set(boxes.map(({ width }) => Math.round(width))).size,
              border: getComputedStyle(first).borderTopWidth,
              corner: getComputedStyle(first).borderTopLeftRadius,
              height: Math.round(boxes[0]?.height ?? 0),
            };
          }),
        ),
      );

    await caption(browser, component, "Upright: before (off). Each group is a row.");
    expect((await looks()).map(({ rows }) => rows)).toEqual([1, 1]);
    await toggle("Upright");
    await caption(browser, component, "Upright: after (on). Each group is a column of one width.");
    expect((await looks()).map(({ rows, widths }) => [rows, widths])).toEqual([
      [3, 1],
      [3, 1],
    ]);
    await toggle("Upright");

    await caption(browser, component, "Thick borders: before (off). They are 1 px thick.");
    expect((await looks()).map(({ border }) => border)).toEqual(["1px", "1px"]);
    await toggle("Thick borders");
    await caption(browser, component, "Thick borders: after (on). They are 4 px thick.");
    expect((await looks()).map(({ border }) => border)).toEqual(["4px", "4px"]);
    await toggle("Thick borders");

    await caption(browser, component, "Square corners: before (off). The ends are round.");
    for (const { corner } of await looks()) expect(corner).not.toBe("0px");
    await toggle("Square corners");
    await caption(browser, component, "Square corners: after (on). The ends are square.");
    expect((await looks()).map(({ corner }) => corner)).toEqual(["0px", "0px"]);

    await caption(browser, component, "Large: before (off).");
    const before = await looks();
    await toggle("Large");
    await caption(browser, component, "Large: after (on). Every button is taller.");
    const after = await looks();
    expect(after.map(({ height }, at) => height > (before[at]?.height ?? height))).toEqual([
      true,
      true,
    ]);
  });
});
