import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import {
  timeGridNames,
  timeGridSectionId,
  timeGridTimes,
} from "#/src/sections/time-grid-setups.ts";
import { timePickerNames, timePickerSectionId } from "#/src/sections/time-picker-setups.ts";
import { asks, asksToClear } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(
  showsOnly("../../src/sections/TimePickerSection.tsx", "../../src/sections/TimeGridSection.tsx"),
);

describe("an agent on the development playground", () => {
  test("fills a TimePicker, is told that a time past the limit did not go in, and clears it", async ({
    browser,
    hydrated,
  }) => {
    const component = "TimePicker";
    await focusOn(browser, timePickerSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timePickerSectionId);
    const picker = section.getByRole("group", { name: timePickerNames.live, exact: true });
    const hours = picker.getByRole("spinbutton", { name: timePickerNames.hours, exact: true });
    const minutes = picker.getByRole("spinbutton", { name: timePickerNames.minutes, exact: true });
    const held = section.getByRole("status");
    const label = timePickerNames.live;

    const filled = { image: "agent-fills-time", parts: [picker, held] };
    await caption(browser, component, "エージェントに頼む前：12:00。", filled);
    expect(await asks(page, label, "15:30")).toEqual({ ok: true, value: "15:30" });
    expect([await hours.inputValue(), await minutes.inputValue()]).toEqual(["15", "30"]);
    expect(await held.textContent()).toBe("15:30");
    await settled(page);
    await caption(browser, component, "15:30 を頼んだ後：欄に入り、アプリに届いた。", filled);

    await section.getByRole("button", { name: "Hold it to 10:00 to 18:00", exact: true }).click();
    await section.evaluate((element) => element.scrollIntoView());
    const limited = { image: "agent-time-past-limit", parts: [picker, held] };
    await caption(browser, component, "18:00 までの制限で、19:00 を頼む前：15:30。", limited);
    expect(await asks(page, label, "19:00")).toEqual({ ok: false, value: "15:30" });
    expect(await held.textContent()).toBe("15:30");
    await caption(browser, component, "19:00 を頼んだ後：変わらず、失敗と伝わる。", limited);

    const cleared = { image: "agent-clears-time", parts: [picker, held] };
    await caption(browser, component, "消すよう頼む前：15:30。", cleared);
    expect(await asksToClear(page, label)).toEqual({ ok: true, value: "" });
    expect(await held.textContent()).toBe("nothing");
    await settled(page);
    await caption(browser, component, "消すよう頼んだ後：欄が空になり、アプリに届いた。", cleared);
  });

  test("chooses a time of a TimeGrid and clears it", async ({ browser, hydrated }) => {
    const component = "TimeGrid";
    await focusOn(browser, timeGridSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, timeGridSectionId);
    const label = timeGridNames.held;
    const grid = section.getByRole("group", { name: label, exact: true });
    const held = section.getByRole("status", { name: timeGridNames.shown, exact: true });
    const pressed = grid.locator('[aria-pressed="true"]');

    const chosen = { image: "agent-chooses-time", parts: [grid, held] };
    await caption(browser, component, "エージェントに頼む前：11:30 が選ばれている。", chosen);
    expect(await asks(page, label, timeGridTimes.last)).toEqual({
      ok: true,
      value: `${timeGridTimes.last}:00`,
    });
    expect(await pressed.allTextContents()).toEqual([timeGridTimes.last]);
    await settled(page);
    await caption(browser, component, "13:30 を頼んだ後：選ばれ、アプリに届いた。", chosen);

    const cleared = { image: "agent-clears-grid", parts: [grid, held] };
    await caption(browser, component, "選択を外すよう頼む前：13:30 が選ばれている。", cleared);
    expect(await asksToClear(page, label)).toEqual({ ok: true, value: "" });
    expect(await pressed.count()).toBe(0);
    await settled(page);
    await caption(browser, component, "頼んだ後：選択が外れ、アプリに届いた。", cleared);
  });
});
