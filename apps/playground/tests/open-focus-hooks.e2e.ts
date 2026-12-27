import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { hookExample } from "#/tests/support/hook-example.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/OpenFocusHooksSection.tsx"));

const sectionId = "open-focus-hooks";

describe("the open and focus hooks on a freshly hydrated page", () => {
  test("createCollapse opens a panel to the height of its content, tells its state and counts each finished move", async ({
    hydrated,
  }) => {
    const hook = "createCollapse";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field, example } = hookExample(hydrated, sectionId, hook);
    const panel = example.getByText(/^Open on weekdays/);

    await reads("State", "exited");
    expect(await panel.isVisible()).toBe(false);
    await caption(hydrated, hook, "Before: the panel is closed.");
    await press("Opening hours");
    await reads("State", "entered");
    await reads("Finished moves", "1");
    expect(await panel.isVisible()).toBe(true);
    await caption(hydrated, hook, "After a press: the panel is open.");
    await field("Move slowly").check();
    await press("Opening hours");
    await reads("State", "exiting");
    await reads("State", "exited");
    await reads("Finished moves", "2");
    await caption(hydrated, hook, "After a slow close: the panel is gone again.");
  });

  test("createHorizontalCollapse opens a panel to the width of its content and can keep the box of a closed one", async ({
    hydrated,
  }) => {
    const hook = "createHorizontalCollapse";
    await focusOn(hydrated, sectionId, hook);
    const { press, reads, field, example } = hookExample(hydrated, sectionId, hook);
    const panel = example.locator("[inert], [aria-hidden=false]");
    const shape = () =>
      panel.evaluate((box: HTMLElement) => [getComputedStyle(box).display, box.offsetWidth]);

    expect(await shape()).toEqual(["none", 0]);
    await caption(hydrated, hook, "Before: the side panel is closed.");
    await field("Keep the closed panel's box").check();
    await expect.poll(shape).toEqual(["block", 0]);
    await press("Side panel");
    await reads("State", "entered");
    expect(
      await example.getByText("This panel is 240 pixels wide.", { exact: true }).isVisible(),
    ).toBe(true);
    await caption(hydrated, hook, "After a press: the side panel is open.");
    await press("Side panel");
    await reads("State", "exited");
    expect(await shape()).toEqual(["block", 0]);
  });

  test("createClickOutside closes on a press outside, in a frame too, not on one inside, and on focus that leaves when asked", async ({
    hydrated,
  }) => {
    const hook = "createClickOutside";
    await focusOn(hydrated, sectionId, hook);
    const { page, example, press, reads, field, button } = hookExample(hydrated, sectionId, hook);
    const focused = () => page.evaluate(() => document.activeElement?.textContent);

    await reads("Order", "closed");
    await press("Sort by");
    await press("Name");
    await reads("Order", "open");
    await caption(hydrated, hook, "Before: a press inside leaves the order open.");
    await press("A button outside");
    await reads("Order", "closed");
    await caption(hydrated, hook, "After a press outside: it is closed.");
    await field("Listen outside").uncheck();
    await press("Sort by");
    await press("A button outside");
    await reads("Order", "open");
    await press("Sort by");
    await field("Listen outside").check();
    await field("Close when focus leaves too").check();
    await button("Sort by").focus();
    await page.keyboard.press("Enter");
    await reads("Order", "open");
    for (const inside of ["Name", "Date"]) {
      await page.keyboard.press("Tab");
      await expect.poll(focused).toBe(inside);
    }
    await reads("Order", "open");
    await page.keyboard.press("Tab");
    await reads("Order", "closed");
    await caption(hydrated, hook, "After focus went to a button outside: it is closed.");
    expect(await focused()).toBe("A button outside");

    await field("Close when focus leaves too").uncheck();
    await press("Sort by");
    await reads("Order", "open");
    await example.frameLocator("iframe").locator("p").click();
    await reads("Order", "closed");
    await caption(hydrated, hook, "After a press in a frame outside: it is closed.");
  });

  test("createFocusTrap moves focus into a form, keeps Tab there and lets it go", async ({
    hydrated,
  }) => {
    const hook = "createFocusTrap";
    await focusOn(hydrated, sectionId, hook);
    const { page, example, press, reads, field, button } = hookExample(hydrated, sectionId, hook);
    const hasFocus = (name: string) =>
      expect
        .poll(() => field(name).evaluate((input) => input === document.activeElement))
        .toBe(true);

    await reads("Tab stays in the form", "false");
    await caption(hydrated, hook, "Before: Tab goes through the page.");
    await press("Keep Tab in the form");
    await hasFocus("Street");
    await button("Let Tab go").focus();
    await page.keyboard.press("Tab");
    await hasFocus("Street");
    await page.keyboard.press("Shift+Tab");
    await expect
      .poll(() => button("Let Tab go").evaluate((last) => last === document.activeElement))
      .toBe(true);
    await caption(hydrated, hook, "After the press: Tab goes round inside the form.");
    await page.keyboard.press("Enter");
    await reads("Tab stays in the form", "false");
    await page.keyboard.press("Tab");
    await expect
      .poll(() =>
        example
          .getByRole("group", { name: "Address", exact: true })
          .evaluate((form) => form.contains(document.activeElement)),
      )
      .toBe(false);
    await field("Start at City").check();
    await press("Keep Tab in the form");
    await hasFocus("City");
    await caption(hydrated, hook, "After Start at City: focus enters at City.");
  });

  test("createFocusReturn gives focus back to the button that opened a note, at the close or when asked", async ({
    hydrated,
  }) => {
    const hook = "createFocusReturn";
    await focusOn(hydrated, sectionId, hook);
    const { page, press, field, button } = hookExample(hydrated, sectionId, hook);
    const focused = () => page.evaluate(() => document.activeElement?.textContent?.trim());
    const openByKey = async (name: string) => {
      await button(name).focus();
      await page.keyboard.press("Enter");
      await expect
        .poll(() => field("Text").evaluate((input) => input === document.activeElement))
        .toBe(true);
    };

    await openByKey("Write another note");
    await caption(hydrated, hook, "Before: focus is in the note.");
    await page.keyboard.press("Escape");
    await expect.poll(focused).toBe("Write another note");
    await caption(hydrated, hook, "After Escape: focus is on the button that opened it.");
    await field("Give focus back on close").uncheck();
    await openByKey("Write a note");
    await page.keyboard.press("Escape");
    await expect.poll(() => field("Text").count()).toBe(0);
    expect(await focused()).not.toBe("Write a note");
    await press("Go to the button that opened it");
    await expect.poll(focused).toBe("Write a note");
    await caption(hydrated, hook, "After it was asked for: focus is on the first button.");
  });

  test("createHover tells while the pointer is over a card", async ({ hydrated }) => {
    const hook = "createHover";
    await focusOn(hydrated, sectionId, hook);
    const { page, reads, example } = hookExample(hydrated, sectionId, hook);

    await page.mouse.move(0, 0);
    await reads("Pointer over the card", "false");
    await caption(hydrated, hook, "Before: the pointer is elsewhere.");
    await example.getByText("Move the pointer over this card", { exact: true }).hover();
    await reads("Pointer over the card", "true");
    await caption(hydrated, hook, "After the pointer moved over the card: true.");
    await page.mouse.move(0, 0);
    await reads("Pointer over the card", "false");
  });
});
