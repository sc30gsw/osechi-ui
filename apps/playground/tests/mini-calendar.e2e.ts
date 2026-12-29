import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  miniCalendarNames,
  miniCalendarSectionId,
  miniCalendarSettings,
} from "#/src/sections/mini-calendar-setups.ts";
import { stableClass } from "../../../packages/core/src/stable-class.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/MiniCalendarSection.tsx"));

const component = "MiniCalendar";
const partOf = (part: string) => `.${stableClass("MiniCalendar", part)}`;
const day = partOf("day");
const partRead = { previous: partOf("control"), day, next: partOf("control"), row: partOf("days") };

describe("the MiniCalendar section in a freshly hydrated page", () => {
  test("the arrows turn a week on and back, and a press on a day chooses it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, miniCalendarSectionId, component);
    const calendar = inSection(playwrightPage(hydrated), miniCalendarSectionId).getByRole("group", {
      name: miniCalendarNames.chosen,
    });
    const first = () => calendar.locator(day).first().textContent();
    const chosen = calendar.getByRole("button", { pressed: true });

    await caption(browser, component, "Before: seven days from February 26, the 27th is chosen.");
    expect(await first()).toBe("Feb 26");
    expect(await chosen.allTextContents()).toEqual(["Feb 27"]);

    await calendar.getByRole("button", { name: "Mar 2, 2 March 2026", exact: true }).click();
    await expect.poll(() => chosen.allTextContents()).toEqual(["Mar 2"]);
    await caption(browser, component, "After: a press on March 2 chooses it.");

    await calendar.getByRole("button", { name: "Next", exact: true }).click();
    await expect.poll(first).toBe("Mar 5");
    await caption(browser, component, "After: the right arrow goes seven days on, to March 5.");

    const previous = calendar.getByRole("button", { name: "Previous", exact: true });
    await previous.click();
    await previous.click();
    await expect.poll(first).toBe("Feb 19");
    await caption(browser, component, "After: the left arrow, twice, goes back to February 19.");
  });

  test("the keyboard reaches the arrows and each day, and Enter and Space press them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, miniCalendarSectionId, component);
    const page = playwrightPage(hydrated);
    const calendar = inSection(page, miniCalendarSectionId).getByRole("group", {
      name: miniCalendarNames.chosen,
    });
    const chosen = calendar.getByRole("button", { pressed: true });

    await calendar.getByRole("button", { name: "Previous", exact: true }).focus();
    await caption(browser, component, "Before: focus is on the left arrow.");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect.poll(() => chosen.allTextContents()).toEqual(["Feb 26"]);
    await caption(browser, component, "After: Tab goes to the first day and Space chooses it.");

    await calendar.getByRole("button", { name: "Next", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => calendar.locator(day).first().textContent()).toBe("Mar 5");
    await caption(browser, component, "After: Enter on the right arrow turns seven days on.");
  });

  test("the limits disable the arrow and the days past them, and the app's own class wins over the look of the days", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, miniCalendarSectionId, component);
    const calendar = inSection(playwrightPage(hydrated), miniCalendarSectionId).getByRole("group", {
      name: miniCalendarNames.limited,
    });
    const next = calendar.getByRole("button", { name: "Next", exact: true });

    await caption(browser, component, "Before: no day comes before the first, the left is dimmed.");
    expect(await calendar.getByRole("button", { name: "Previous", exact: true }).isDisabled()).toBe(
      true,
    );
    expect(await next.isDisabled()).toBe(false);

    await next.click();
    await expect.poll(() => next.isDisabled()).toBe(true);
    await caption(
      browser,
      component,
      "After: March 7 is the last day, the days past it are dimmed.",
    );
    expect(await calendar.locator(`${day}:disabled`).allTextContents()).toEqual([
      "Mar 8",
      "Mar 9",
      "Mar 10",
      "Mar 11",
    ]);
    expect(
      await calendar
        .locator(partOf("days"))
        .evaluate((row) => getComputedStyle(row).backgroundColor),
    ).toBe("oklch(0.58 0.22 20)");
  });

  test("from right to left the previous arrow stands and points to the right", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, miniCalendarSectionId, component);
    const arrows = await inSection(playwrightPage(hydrated), miniCalendarSectionId)
      .getByRole("group", { name: miniCalendarNames.rightToLeft })
      .locator("button[data-direction]")
      .evaluateAll((controls) =>
        controls.map((control) => {
          const icon = control.firstElementChild;
          if (icon === null) throw new Error("the control has no arrow.");
          return {
            direction: control.getAttribute("data-direction"),
            left: control.getBoundingClientRect().left,
            pointsRight: new DOMMatrix(getComputedStyle(icon).transform).b < 0,
          };
        }),
      );
    const [previous, next] = arrows;

    await caption(browser, component, "From right to left, the two arrows change sides.");
    expect(arrows.map(({ direction, pointsRight }) => [direction, pointsRight])).toEqual([
      ["previous", true],
      ["next", false],
    ]);
    expect(previous?.left).toBeGreaterThan(Number(next?.left));
  });

  test("the app keeps the first day, hears each turn and can go back on its own", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, miniCalendarSectionId, component);
    const held = inSection(playwrightPage(hydrated), miniCalendarSectionId).getByRole("group", {
      name: miniCalendarNames.held,
    });
    const told = held.locator("output");
    const days = held.locator(day);

    expect(await told.textContent()).toBe("2026-02-26, not turned yet");
    await caption(browser, component, "Before: the app keeps February 26 as the first day.");

    await held.getByRole("button", { name: "Next", exact: true }).click();
    await expect.poll(() => told.textContent()).toBe("2026-03-01, turned on");
    expect(await days.allTextContents()).toEqual(["Mar 1", "Mar 2", "Mar 3"]);
    await caption(browser, component, "After: the right arrow tells the app March 1.");

    await held.getByRole("button", { name: "Previous", exact: true }).click();
    await held.getByRole("button", { name: "Previous", exact: true }).click();
    await expect.poll(() => told.textContent()).toBe("2026-02-23, turned back");

    await held.getByRole("button", { name: "Back to the first day", exact: true }).click();
    await expect.poll(() => days.allTextContents()).toEqual(["Feb 26", "Feb 27", "Feb 28"]);
    await caption(browser, component, "After: the app goes back to February 26 by itself.");
  });

  for (const { name, of, changes } of miniCalendarSettings) {
    test(`${name} changes a MiniCalendar when it is switched on, and gives it back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, miniCalendarSectionId, component);
      const settings = inSection(playwrightPage(hydrated), miniCalendarSectionId).getByRole(
        "group",
        { name: miniCalendarNames.settings },
      );
      const setting = settings.getByRole("checkbox", { name, exact: true });
      const parts = settings.locator(partRead[of]);
      const read = of === "next" ? parts.last() : parts.first();
      const look = () =>
        read.evaluate(
          (node, property) =>
            property === "text"
              ? (node.textContent ?? "")
              : (node.getAttribute(property) ?? getComputedStyle(node).getPropertyValue(property)),
          changes,
        );

      const off = await look();
      await caption(browser, component, `Before: ${name} is off, ${changes} is "${off}".`);
      await setting.check();
      await expect.poll(look).not.toBe(off);
      await caption(browser, component, `After: ${name} is on, ${changes} is "${await look()}".`);
      await setting.uncheck();
      await expect.poll(look).toBe(off);
    });
  }
});
