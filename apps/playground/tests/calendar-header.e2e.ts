import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  calendarHeaderNames,
  calendarHeaderSectionId,
  calendarHeaderSettings,
} from "#/src/sections/calendar-header-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/CalendarHeaderSection.tsx"));

const component = "CalendarHeader";

describe("the CalendarHeader section in a freshly hydrated page", () => {
  test("the arrows turn the month of an element label whose press handler a condition picks, and a press on it goes up to the year", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, calendarHeaderSectionId, component);
    const header = inSection(playwrightPage(hydrated), calendarHeaderSectionId).getByRole("group", {
      name: calendarHeaderNames.turned,
    });
    const previous = header.getByRole("button", { name: "Previous", exact: true });
    const level = header.locator("[data-level-control]");

    await caption(browser, component, "Before: the header shows February 2026.");
    expect(await level.textContent()).toBe("February 2026");

    await header.getByRole("button", { name: "Next", exact: true }).click();
    await expect.poll(() => level.textContent()).toBe("March 2026");
    await caption(browser, component, "The right arrow turned the page to March 2026.");

    await previous.click();
    await previous.click();
    await expect.poll(() => level.textContent()).toBe("January 2026");
    await expect.poll(() => previous.isDisabled()).toBe(true);
    await caption(browser, component, "January is the first month, so the left arrow is dimmed.");

    await level.click();
    await expect.poll(() => level.textContent()).toBe("2026");
    expect(await level.evaluate((shown) => shown.localName)).toBe("div");
    await caption(browser, component, "A press on the month went up to the year.");
  });

  test("the keyboard reaches the arrows and the label, and turns the month", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, calendarHeaderSectionId, component);
    const page = playwrightPage(hydrated);
    const header = inSection(page, calendarHeaderSectionId).getByRole("group", {
      name: calendarHeaderNames.turned,
    });
    const focused = () =>
      page.evaluate(() => document.activeElement?.getAttribute("data-direction") ?? "level");

    await header.getByRole("button", { name: "Previous", exact: true }).focus();
    await page.keyboard.press("Tab");
    expect(await focused()).toBe("level");
    await page.keyboard.press("Tab");
    expect(await focused()).toBe("next");
    await page.keyboard.press("Enter");
    await expect
      .poll(() => header.locator("[data-level-control]").textContent())
      .toBe("March 2026");
    await caption(browser, component, "Tab reaches the right arrow, and Enter turns the page.");
  });

  test("the app's own class on a part and a style prop win over the look of a CalendarHeader", async ({
    browser,
    hydrated,
    expected,
  }) => {
    await focusOn(browser, calendarHeaderSectionId, component);
    const header = inSection(playwrightPage(hydrated), calendarHeaderSectionId).getByRole("group", {
      name: calendarHeaderNames.own,
    });

    await caption(browser, component, "The page gives this header a red label and padding.");
    expect(await header.evaluate((root) => getComputedStyle(root).paddingBottom)).toBe(
      expected("--osechi-spacing-md"),
    );
    expect(
      await header
        .getByRole("button", { name: "August 2026", exact: true })
        .evaluate((level) => getComputedStyle(level).backgroundColor),
    ).toBe("oklch(0.58 0.22 20)");
  });

  test("from right to left the previous arrow stands and points to the right", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, calendarHeaderSectionId, component);
    const arrows = await inSection(playwrightPage(hydrated), calendarHeaderSectionId)
      .getByRole("group", { name: calendarHeaderNames.rightToLeft })
      .locator("button[data-direction]")
      .evaluateAll((controls) =>
        controls.map((control) => {
          const icon = control.firstElementChild;
          if (icon === null) throw new Error("the control has no icon.");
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

  for (const { name, changes } of calendarHeaderSettings) {
    test(`${name} changes the ${changes} of a CalendarHeader when it is switched on, and gives them back when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, calendarHeaderSectionId, component);
      const settings = inSection(playwrightPage(hydrated), calendarHeaderSectionId).getByRole(
        "group",
        { name: calendarHeaderNames.settings },
      );
      const setting = settings.getByRole("checkbox", { name, exact: true });
      const shown = () =>
        settings.locator("[data-tried]").evaluate((root, read) => {
          const controls = [...root.children];
          if (read === "sizes") {
            return [root, ...controls].map((element) => {
              const { width, height } = element.getBoundingClientRect();
              return [width, height].map((size) => Math.round(size * 100) / 100).join(" x ");
            });
          }
          if (read === "controls") {
            return controls.map(
              (control) => `${control.getAttribute("data-direction")} ${control.textContent}`,
            );
          }
          return controls.map((control) =>
            ["aria-label", "data-static", "disabled"]
              .map((attribute) => `${attribute}=${control.getAttribute(attribute)}`)
              .join(" "),
          );
        }, changes);

      const off = await shown();
      await caption(browser, component, `Before: ${name} is not chosen.`);
      await setting.check();
      await expect.poll(shown).not.toEqual(off);
      await caption(browser, component, `After: ${name} is chosen, and the header changed.`);
      await setting.uncheck();
      await expect.poll(shown).toEqual(off);
    });
  }
});
