import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  stylesContextFields,
  stylesContextSectionId,
  stylesContextSwitches,
  stylesContextTestIds,
} from "#/src/sections/styles-context-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/StylesContextSection.tsx"));

describe("the context that the functions of classes, styles and vars receive in the playground", () => {
  test("a Group gives its function the width of a child, which follows the children", async ({
    browser,
    hydrated,
  }) => {
    const component = "Group";
    await focusOn(browser, stylesContextSectionId, component);
    const section = inSection(playwrightPage(hydrated), stylesContextSectionId);
    const group = section.getByTestId(stylesContextTestIds.group);
    const first = group.getByRole("button", { name: "Monday", exact: true });
    const still = { image: "group-child-width", parts: [first] };
    const lineAndChild = async () => {
      const line = (await styleOf(group, "background-size")).replaceAll(" ", "");
      const share = Number(/[\d.]+(?=%)/.exec(line)?.[0]);
      const gap = Number(/-?[\d.]+(?=px)/.exec(line)?.[0]);
      const width = (await group.boundingBox())?.width ?? 0;
      return [(width * share) / 100 + gap, (await first.boundingBox())?.width ?? 0];
    };
    const areAlike = async () => {
      const [line, child] = await lineAndChild();
      return Math.abs(line - child) < 1;
    };

    await expect.poll(areAlike).toBe(true);
    const [before] = await lineAndChild();
    await caption(browser, component, "変える前：子は 2 つ。青い線は子 1 つ分の幅。", still);
    await section.getByRole("button", { name: stylesContextSwitches.child, exact: true }).click();
    await expect.poll(async () => (await lineAndChild())[0]).toBeLessThan(before);
    await expect.poll(areAlike).toBe(true);
    await caption(browser, component, "変えた後：子は 3 つ。青い線も短くなった。", still);
  });

  test("a Pill and its group give their functions the size they take and whether a field holds them", async ({
    browser,
    hydrated,
  }) => {
    const component = "Pill / Pill.Group";
    await focusOn(browser, stylesContextSectionId, component);
    const section = inSection(playwrightPage(hydrated), stylesContextSectionId);
    const group = section.getByTestId(stylesContextTestIds.pills);
    const pill = group.locator(".osechi-Pill-root").first();
    const press = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const has = (name: string) =>
      pill.evaluate((element, given) => element.classList.contains(given), name);

    expect([await has("takes-sm"), await has("alone")]).toEqual([true, true]);
    const size = { image: "pill-size", parts: [pill] };
    await caption(browser, component, "変える前：グループは sm。文字は小文字。", size);
    await press(stylesContextSwitches.large);
    await expect.poll(() => has("takes-xl")).toBe(true);
    expect(await styleOf(pill, "text-transform")).toBe("uppercase");
    await caption(browser, component, "変えた後：グループは xl。文字が大文字になった。", size);

    const field = { image: "pill-within-input", parts: [group] };
    expect(await styleOf(group, "outline-style")).toBe("none");
    await caption(browser, component, "入れる前：入力欄の外。点線はない。", field);
    await press(stylesContextSwitches.field);
    await expect.poll(() => has("in-a-field")).toBe(true);
    expect(await styleOf(group, "outline-style")).toBe("dashed");
    await caption(browser, component, "入れた後：入力欄の中。点線がついた。", field);
  });

  test("a FloatingIndicator gives its function whether the user asked for less motion", async ({
    browser,
    hydrated,
  }) => {
    const component = "FloatingIndicator";
    await focusOn(browser, stylesContextSectionId, component);
    const page = playwrightPage(hydrated);
    const indicator = inSection(page, stylesContextSectionId).getByTestId(
      stylesContextTestIds.indicator,
    );
    const still = { image: "indicator-reduced-motion", parts: [indicator] };
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect.poll(() => styleOf(indicator, "outline-style")).toBe("solid");
    await caption(browser, component, "変える前：動きを減らす設定はオフ。枠は実線。", still);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => styleOf(indicator, "outline-style")).toBe("dashed");
    await caption(browser, component, "変えた後：動きを減らす設定はオン。枠は点線。", still);
  });

  test("a field gives its function where text lies beside it, from the prop, the theme and withProps", async ({
    browser,
    hydrated,
  }) => {
    const component = "Input / TextInput";
    await focusOn(browser, stylesContextSectionId, component);
    const section = inSection(playwrightPage(hydrated), stylesContextSectionId);
    const fields = Object.values(stylesContextFields).map((name) =>
      section.getByRole("textbox", { name, exact: true }),
    );
    const lines = () =>
      Promise.all(
        fields.map(async (field) => [
          await styleOf(field, "border-top-width"),
          await styleOf(field, "border-bottom-width"),
        ]),
      );
    const toggle = section.getByRole("button", { name: stylesContextSwitches.error, exact: true });
    await toggle.evaluate((node) => node.scrollIntoView({ block: "start" }));
    const still = { image: "input-offsets", parts: fields };
    const [thin, thick] = ["1px", "4px"];

    await expect.poll(lines).toEqual([
      [thick, thin],
      [thick, thin],
      [thin, thin],
    ]);
    await caption(browser, component, "変える前：説明文が上にある欄だけ、上に青い線。", still);
    await toggle.click();
    await expect.poll(lines).toEqual([
      [thick, thick],
      [thick, thick],
      [thin, thick],
    ]);
    await caption(browser, component, "変えた後：エラーが下に出て、下にも青い線。", still);
  });
});
