import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import type config from "../../../../e2e.dev.config.ts";
import {
  checkboxExtras,
  checkboxNames,
  checkboxSectionId,
} from "#/src/sections/checkbox-setups.ts";
import { radioCities, radioNames, radioSectionId, radioWays } from "#/src/sections/radio-setups.ts";
import { switchNames, switchSectionId } from "#/src/sections/switch-setups.ts";
import { asks, asksToCheck } from "#/tests/support/ask-agent.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as playgroundTest } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const [, busCard] = checkboxExtras;
const [, busWay] = radioWays;
const [, , lastCity] = radioCities;

const base = playgroundTest.extend<{}, {}, typeof config>({});
const test = base.extend(
  showsOnly(
    "../../src/sections/CheckboxSection.tsx",
    "../../src/sections/RadioSection.tsx",
    "../../src/sections/SwitchSection.tsx",
  ),
);

const toTheTop = (section: Locator) => section.evaluate((element) => element.scrollIntoView());

describe("an agent on the development playground", () => {
  test("ticks a box and a card, is told of a tick the app refuses, and cannot tick a disabled box", async ({
    browser,
    hydrated,
  }) => {
    const component = "Checkbox";
    await focusOn(browser, checkboxSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, checkboxSectionId);
    const box = section.getByRole("checkbox", { name: checkboxNames.live, exact: true });
    const card = section.getByRole("checkbox", { name: busCard, exact: true });
    const asked = section.getByRole("status", { name: "Asked for", exact: true });

    const ticked = { image: "agent-ticks", parts: [box, asked] };
    await caption(browser, component, "エージェントに頼む前：箱は空。", ticked);
    expect(await asksToCheck(page, checkboxNames.live, true)).toEqual({ ok: true, checked: true });
    expect(await box.isChecked()).toBe(true);
    await settled(page);
    await caption(browser, component, "オンを頼んだ後：箱に印が付き、アプリに届いた。", ticked);

    const carded = { image: "agent-ticks-card", parts: [card] };
    await caption(browser, component, "カードに頼む前：選ばれていない。", carded);
    expect(await asksToCheck(page, busCard, true)).toEqual({ ok: true, checked: true });
    await settled(page);
    await caption(browser, component, "カードに頼んだ後：選ばれた。", carded);

    await section.getByRole("button", { name: "Refuse the tick", exact: true }).click();
    await toTheTop(section);
    const refused = { image: "agent-tick-refused", parts: [box] };
    await caption(
      browser,
      component,
      "アプリが断る設定で、オフを頼む前：印が付いている。",
      refused,
    );
    expect((await asksToCheck(page, checkboxNames.live, false)).ok).toBe(false);
    await expect.poll(() => box.isChecked()).toBe(true);
    await caption(browser, component, "オフを頼んだ後：アプリが断り、印は付いたまま。", refused);

    await section.getByRole("button", { name: "Turn it off", exact: true }).click();
    await toTheTop(section);
    const off = { image: "agent-tick-disabled", parts: [box] };
    await caption(browser, component, "無効な箱に頼む前：印が付いている。", off);
    expect((await asksToCheck(page, checkboxNames.live, false)).ok).toBe(false);
    expect(await box.isChecked()).toBe(true);
    await caption(browser, component, "無効な箱に頼んだ後：何も変わらない。", off);
  });

  test("chooses in a group of radios by a label, and among cards", async ({
    browser,
    hydrated,
  }) => {
    const component = "Radio";
    await focusOn(browser, radioSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, radioSectionId);
    const bus = section.getByRole("radio", { name: busWay, exact: true });
    const asked = section.getByRole("status", { name: "Asked for", exact: true });
    const kyoto = section.getByRole("radio", { name: lastCity, exact: true });

    const chosen = { image: "agent-chooses", parts: [bus, asked] };
    await caption(browser, component, "エージェントに頼む前：何も選ばれていない。", chosen);
    expect(await asks(page, radioNames.group, busWay)).toEqual({ ok: true, value: busWay });
    expect(await bus.isChecked()).toBe(true);
    await settled(page);
    await caption(browser, component, "バスを頼んだ後：選ばれ、アプリに届いた。", chosen);

    const carded = { image: "agent-chooses-card", parts: [kyoto] };
    await caption(browser, component, "カードに頼む前：別の街が選ばれている。", carded);
    expect(await asks(page, radioNames.cards, lastCity)).toEqual({ ok: true, value: lastCity });
    await settled(page);
    await caption(browser, component, "カードに頼んだ後：頼んだ街が選ばれた。", carded);
  });

  test("turns a switch on, and cannot turn a read-only one off", async ({ browser, hydrated }) => {
    const component = "Switch";
    await focusOn(browser, switchSectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, switchSectionId);
    const wifi = section.getByRole("switch", { name: switchNames.live, exact: true });
    const asked = section.getByRole("status", { name: "Asked for", exact: true });

    const on = { image: "agent-turns-on", parts: [wifi, asked] };
    await caption(browser, component, "エージェントに頼む前：Wi-Fi はオフ。", on);
    expect(await asksToCheck(page, switchNames.live, true)).toEqual({ ok: true, checked: true });
    expect(await wifi.isChecked()).toBe(true);
    await settled(page);
    await caption(browser, component, "オンを頼んだ後：オンになり、アプリに届いた。", on);

    await section.getByRole("button", { name: "Make it read-only", exact: true }).click();
    await toTheTop(section);
    const locked = { image: "agent-switch-read-only", parts: [wifi] };
    await caption(browser, component, "読み取り専用でオフを頼む前：オン。", locked);
    expect((await asksToCheck(page, switchNames.live, false)).ok).toBe(false);
    expect(await wifi.isChecked()).toBe(true);
    await caption(browser, component, "オフを頼んだ後：変わらず、失敗と伝わる。", locked);
  });
});
