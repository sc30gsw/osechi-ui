import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "OverflowList";
const test = base.extend(showsOnly("../src/sections/OverflowListSection.tsx"));

const teas = ["Sencha", "Matcha", "Hojicha", "Genmaicha", "Gyokuro", "Bancha", "Kukicha"];

describe("teas that do not fit in one row", () => {
  test("shows those that fit, and the rest behind a button", async ({ browser, hydrated }) => {
    await focusOn(browser, "overflow-list", component, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "overflow-list");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const press = (name: string) => button(name).click();
    const list = section.locator('[class*="OverflowList-root"]');
    const others = inSection(page, "overflow-list-more");
    const more = section.getByRole("button", { name: /^\+\d$/ });
    const hidden = async () => Number((await more.textContent())?.slice(1));
    const shown = async () => {
      const text = await section.textContent();
      return teas.filter((tea) => text?.includes(tea));
    };

    const stands = () =>
      expect
        .poll(() => section.evaluate((root) => root.ownerDocument.getAnimations().length))
        .toBe(0);

    await expect.poll(async () => (await shown()).length + (await hidden())).toBe(teas.length);
    const before = await hidden();

    const narrow = { image: "narrow", parts: [list, button("Narrow")] };
    await caption(browser, component, "押す前：幅に入るお茶と、残りの数が見える。", narrow);
    await press("Narrow");
    await expect.poll(hidden).toBeGreaterThan(before);
    await caption(browser, component, "押した後：幅が狭くなり、残りの数が増えた。", narrow);

    const rest = { image: "open-the-rest", parts: [more, others] };
    await caption(browser, component, "押す前：残りのお茶は隠れている。", rest);
    await more.click();
    await expect.poll(() => others.getByText("Kukicha", { exact: true }).isVisible()).toBe(true);
    await stands();
    await caption(browser, component, "押した後：残りのお茶が開いた。", rest);
    await more.click();
    await expect.poll(() => others.isVisible()).toBe(false);
    await stands();

    const rows = { image: "max-rows", parts: [list, button("Two rows")] };
    await caption(browser, component, "押す前：1 行だけ見える。", rows);
    await press("Two rows");
    await expect.poll(hidden).toBeLessThanOrEqual(before);
    await caption(browser, component, "押した後：2 行になり、見えるお茶が増えた。", rows);

    const ends = { image: "from-the-start", parts: [list, button("From the start")] };
    await caption(browser, component, "押す前：後ろのお茶が隠れている。", ends);
    await press("From the start");
    await expect.poll(shown).toContain("Kukicha");
    expect(await shown()).not.toContain("Sencha");
    await caption(browser, component, "押した後：前のお茶が隠れ、後ろのお茶が残った。", ends);

    await press("Narrow");
    await expect.poll(async () => (await shown()).length).toBeGreaterThan(3);
    const three = { image: "max-visible-items", parts: [list, button("Three at most")] };
    await caption(browser, component, "押す前：3 つより多く見える。", three);
    await press("Three at most");
    await expect.poll(async () => (await shown()).length).toBe(3);
    await caption(browser, component, "押した後：見えるお茶が 3 つになった。", three);
  });
});
