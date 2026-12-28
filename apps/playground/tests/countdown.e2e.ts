import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/CountdownSection.tsx"));

const sectionId = "countdown";
const name = "createCountdown";
const toTheEnd = { timeout: 9000 };

describe("the countdown on a freshly hydrated page", () => {
  test("from a duration it waits, counts to 0 once started, and lets the code be sent again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const left = section.getByTestId("countdown-left");
    const running = section.getByTestId("countdown-running");
    const send = section.getByRole("button", { name: /^Send/ });

    await expect.poll(() => left.textContent()).toBe("5");
    expect(await running.textContent()).toBe("no");
    await caption(browser, name, "Before: 5 seconds are left, and it waits.");
    await send.click();
    await expect.poll(() => running.textContent()).toBe("yes");
    expect(await send.isDisabled()).toBe(true);
    await caption(browser, name, "After a click on Send the code: it counts down.");
    await expect.poll(() => left.textContent(), toTheEnd).toBe("0");
    await expect.poll(() => running.textContent()).toBe("no");
    expect(await section.getByTestId("countdown-finished").textContent()).toBe("1");
    expect(await send.isDisabled()).toBe(false);
    await caption(browser, name, "At 0: it stops, onComplete ran once, and Send works again.");
    await send.click();
    await expect.poll(() => section.getByTestId("countdown-sent").textContent()).toBe("2");
    await expect.poll(() => running.textContent()).toBe("yes");
    await caption(browser, name, "After a second click: it counts from 5 again.");
  });

  test("Stop keeps the time left and Reset puts it back, with a tick each 100 ms", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const left = section.getByTestId("countdown-left");
    const running = section.getByTestId("countdown-running");

    await caption(browser, name, "Before: interval is 1000, and the time left is 5.");
    await section.getByLabel("interval 100", { exact: true }).check();
    await section.getByRole("button", { name: "Send the code", exact: true }).click();
    await expect.poll(async () => Number(await left.textContent())).toBeLessThan(4.9);
    await caption(browser, name, "With interval 100: the time left moves ten times a second.");
    await section.getByRole("button", { name: "Stop", exact: true }).click();
    await expect.poll(() => running.textContent()).toBe("no");
    const kept = await left.textContent();
    await caption(browser, name, `After Stop: ${kept} seconds stay.`);
    await page.waitForTimeout(500);
    expect(await left.textContent()).toBe(kept);
    expect(kept).not.toBe("5.0");
    await section.getByRole("button", { name: "Reset", exact: true }).click();
    await expect.poll(() => left.textContent()).toBe("5.0");
    await caption(browser, name, "After Reset: 5.0 seconds are back.");
  });

  test("a start in onComplete counts again", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const left = section.getByTestId("countdown-left");

    await caption(browser, name, "Before: onComplete is set to start it again.");
    await section.getByLabel("start again in onComplete", { exact: true }).check();
    await section.getByRole("button", { name: "Send the code", exact: true }).click();
    await expect
      .poll(() => section.getByTestId("countdown-finished").textContent(), toTheEnd)
      .toBe("1");
    await expect.poll(() => left.textContent()).toBe("4");
    expect(await section.getByTestId("countdown-running").textContent()).toBe("yes");
    await caption(browser, name, "After 0: it counts from 5 again by itself.");
  });

  test("to a date it starts by itself, follows a new date, and stops at an invalid one", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, name);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const sale = section.getByTestId("countdown-sale");
    const state = section.getByTestId("countdown-sale-state");
    const press = (button: string) =>
      section.getByRole("button", { name: button, exact: true }).click();

    await expect.poll(() => sale.textContent()).toBe("00:00:00");
    expect(await state.textContent()).toBe("not on");
    await caption(browser, name, "Before: there is no date, and it does not run.");
    await press("Sale ends in 25 hours");
    await expect.poll(() => state.textContent()).toBe("on now");
    expect(await sale.textContent()).toMatch(/^25:0[01]:\d\d$/);
    await caption(browser, name, "After a date 25 hours away: it starts by itself.");
    await press("Invalid date");
    await expect.poll(() => state.textContent()).toBe("not on");
    expect(await sale.textContent()).toBe("00:00:00");
    await caption(browser, name, "After an invalid date: it stops at 0.");
    await press("Sale ends in 4 seconds");
    await expect.poll(() => state.textContent()).toBe("on now");
    await expect.poll(() => state.textContent(), toTheEnd).toBe("not on");
    expect(await sale.textContent()).toBe("00:00:00");
    await caption(browser, name, "At the date: it reaches 0 and stops.");
  });
});
