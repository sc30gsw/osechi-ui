import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type config from "../../../../e2e.dev.config.ts";
import {
  pickerInputNames,
  pickerInputSettings,
  pickerInputsSectionId,
  toldName,
} from "#/src/sections/picker-inputs-setups.ts";
import { asks, asksToClear } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(showsOnly("../../src/sections/PickerInputsSection.tsx"));

describe("an agent on the development playground", () => {
  test("fills a DatePickerInput, is told that a read-only one did not change, and clears it", async ({
    browser,
    hydrated,
  }) => {
    const component = "DatePickerInput";
    await browser.setViewport({ width: 1280, height: 900 });
    await focusOn(browser, pickerInputsSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, pickerInputsSectionId);
    const label = pickerInputNames.visit;
    const input = section.getByRole("button", { name: new RegExp(`^${label}( |$)`) });
    const told = section.getByRole("status", { name: toldName, exact: true });

    const filled = { image: "agent-fills-date", parts: [input, told] };
    await caption(browser, component, "前：エージェントに頼む前。日付は空。", filled);
    expect(await asks(page, label, "2026-03-20")).toEqual({ ok: true, value: "2026-03-20" });
    expect(await input.textContent()).toContain("March 20, 2026");
    expect(await told.textContent()).toBe('"2026-03-20"');
    await settled(page);
    await caption(browser, component, "後：3 月 20 日を頼むと、入力欄とアプリに入る。", filled);

    const readOnly = section.getByRole("checkbox", {
      name: pickerInputSettings.readOnly,
      exact: true,
    });
    await readOnly.check();
    const refused = { image: "agent-read-only-date", parts: [input, told] };
    await caption(browser, component, "前：値を変えられない設定にした。", refused);
    expect(await asks(page, label, "2026-03-21")).toEqual({ ok: false, value: "2026-03-20" });
    expect(await told.textContent()).toBe('"2026-03-20"');
    await caption(browser, component, "後：21 日を頼んでも変わらず、失敗と伝わる。", refused);
    await readOnly.uncheck();

    const cleared = { image: "agent-clears-date", parts: [input, told] };
    await caption(browser, component, "前：3 月 20 日が入っている。", cleared);
    expect(await asksToClear(page, label)).toEqual({ ok: true, value: "" });
    expect(await told.textContent()).toBe("null");
    await settled(page);
    await caption(browser, component, "後：消すよう頼むと、空に戻る。", cleared);
  });

  test("gives a range its two ends, and is told that one end alone did not go in", async ({
    browser,
    hydrated,
  }) => {
    const component = "DatePickerInput";
    await browser.setViewport({ width: 1280, height: 900 });
    await focusOn(browser, pickerInputsSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, pickerInputsSectionId);
    const label = pickerInputNames.stay;
    const input = section.getByRole("button", { name: new RegExp(`^${label}( |$)`) });
    const told = section.getByRole("status", { name: toldName, exact: true });
    const ends = ["2026-03-15", "2026-03-20"] as const;

    const filled = { image: "agent-fills-range", parts: [input, told] };
    await caption(browser, component, "前：エージェントに頼む前。期間は空。", filled);
    expect(await asks(page, label, ends)).toEqual({ ok: true, value: [...ends] });
    expect(await input.textContent()).toContain("2026/03/15 to 2026/03/20");
    await settled(page);
    await caption(browser, component, "後：始まりと終わりを頼むと、期間が入る。", filled);

    const half = { image: "agent-half-range", parts: [input, told] };
    await caption(browser, component, "前：15 日から 20 日まで入っている。", half);
    expect(await asks(page, label, [ends[0]])).toEqual({ ok: false, value: [...ends] });
    await caption(browser, component, "後：片方だけを頼むと変わらず、失敗と伝わる。", half);
  });
});
