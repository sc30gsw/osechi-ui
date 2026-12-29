import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { teaIsReady, timerNames, timerSectionId, timerTold } from "#/src/sections/timer-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TimerSection.tsx"));

const component = "Timer";
const often = { intervals: [100] };
const toTheEnd = { ...often, timeout: 9000 };

const partsOf = (page: ReturnType<typeof playwrightPage>) => {
  const section = inSection(page, timerSectionId);
  const timer = section.getByRole("timer", { name: timerNames.timer, exact: true });
  const readout = section.getByRole("timer", { name: timerNames.readout, exact: true });
  const told = section.getByRole("status", { name: timerNames.told, exact: true });
  return {
    timer,
    seconds: async () => Number(await timer.locator("[data-segment=seconds]").textContent()),
    tea: section.getByRole("timer", { name: timerNames.tea, exact: true }),
    teaTold: () =>
      section.getByRole("status", { name: timerNames.teaTold, exact: true }).textContent(),
    readout: () => readout.textContent(),
    told: () => told.textContent(),
    press: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    setting: (name: string) => section.getByRole("checkbox", { name, exact: true }),
  };
};

describe("the timer on a freshly hydrated page", () => {
  test("from 5 seconds it counts down once started, stops at 0, tells the app, and starts again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timerSectionId, component);
    const { seconds, readout, told, press } = partsOf(playwrightPage(hydrated));

    expect(await seconds()).toBe(5);
    expect(await readout()).toBe("00:05.0");
    await caption(browser, component, "Before: 5 seconds are left, and it waits.");
    await press("Start");
    await expect.poll(seconds, often).toBe(4);
    await caption(browser, component, "After Start: it counts down.");
    await expect.poll(seconds, toTheEnd).toBe(0);
    await expect.poll(told).toBe(`${timerTold}, 1`);
    await caption(browser, component, "At 0: it stops, and the app is told once.");
    await press("Start");
    await expect.poll(seconds, often).toBe(4);
    expect(await told()).toBe(`${timerTold}, 1`);
    await caption(browser, component, "After a second Start: it counts from 5 again.");
  });

  test("Pause keeps the time, Resume goes on from it, Reset puts 5 seconds back and Restart starts from them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timerSectionId, component);
    const page = playwrightPage(hydrated);
    const { seconds, readout, press } = partsOf(page);

    await caption(browser, component, "Before: it waits at 5 seconds.");
    await press("Start");
    await expect.poll(seconds, often).toBe(4);
    await press("Pause");
    const kept = await readout();
    await page.waitForTimeout(1200);
    expect(await readout()).toBe(kept);
    await caption(browser, component, `After Pause: ${kept} stays.`);
    await press("Resume");
    await expect.poll(seconds, often).toBe(3);
    await caption(browser, component, "After Resume: it goes on from there.");
    await press("Reset");
    await expect.poll(readout, often).toBe("00:05.0");
    await page.waitForTimeout(1200);
    expect(await readout()).toBe("00:05.0");
    await caption(browser, component, "After Reset: 5 seconds are back, and it waits.");
    await press("Restart");
    await expect.poll(seconds, often).toBe(4);
    await caption(browser, component, "After Restart: it counts from 5 seconds.");
  });

  test("a new start time stops it, Count up counts up, and a target stops it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timerSectionId, component);
    const { seconds, readout, told, press, setting } = partsOf(playwrightPage(hydrated));

    await press("Start");
    await expect.poll(seconds, often).toBe(4);
    await caption(browser, component, "Before: it counts down from 5 seconds.");
    await setting(timerNames.other).check();
    await expect.poll(readout, often).toBe("01:00.0");
    await caption(browser, component, "After a new startMs: 1 minute is there, and it waits.");
    await setting(timerNames.other).uncheck();
    await expect.poll(readout, often).toBe("00:05.0");

    await setting(timerNames.countsUp).check();
    await press("Start");
    await expect.poll(seconds, often).toBe(6);
    await caption(browser, component, "With Count up: it goes up from 5 seconds.");
    await setting(timerNames.countsUp).uncheck();

    await setting(timerNames.stopsAtTwo).check();
    await setting(timerNames.tenths).check();
    await press("Start");
    await expect.poll(readout, often).toMatch(/^00:04\.[1-9]00$/);
    await caption(
      browser,
      component,
      "With a tick each 100 ms: the time moves ten times a second.",
    );
    await expect.poll(told, toTheEnd).toBe(`${timerTold}, 1`);
    expect(await readout()).toBe("00:02.0");
    await caption(browser, component, "With a target of 2 seconds: it stops there.");
  });

  test("a timer with autoStart starts as the page shows it, tells the app each tick, and stops at its target", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, timerSectionId, component);
    const { tea, teaTold } = partsOf(playwrightPage(hydrated));

    await expect.poll(teaTold, toTheEnd).toBe(teaIsReady);
    expect(await tea.textContent()).toBe("1s");
    await caption(browser, component, "The tea counted from 3 seconds to 1 by itself.");
  });
});
