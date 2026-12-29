import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import {
  type checkboxGroupSettings,
  type checkboxLooks,
  checkboxLooksNames,
  checkboxLooksSectionId,
  checkboxToppings,
} from "#/src/sections/checkbox-looks-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { styleOf } from "#/tests/support/style-of.ts";

const test = base.extend(showsOnly("../src/sections/CheckboxLooksSection.tsx"));

function partsOf(page: Page) {
  const section = inSection(page, checkboxLooksSectionId);
  const box = (name: string) => section.getByRole("checkbox", { name, exact: true });
  return {
    section,
    box,
    gift: box(checkboxLooksNames.wrap),
    mark: section.getByRole("img", { name: checkboxLooksNames.plain, exact: true }),
    message: (text: string) => section.getByText(text, { exact: true }),
    press: async (
      name: (typeof checkboxLooks)[number] | (typeof checkboxGroupSettings)[number],
      shown: Locator,
    ) => {
      await section.getByRole("button", { name, exact: true }).click();
      await shown.evaluate((node) => node.scrollIntoView({ block: "center" }));
    },
    ticked: async (names: readonly string[]) => {
      const states = await Promise.all(names.map((name) => box(name).isChecked()));
      return names.filter((_, index) => states[index]);
    },
  };
}

describe("the looks of the checkboxes of the playground", () => {
  test("a checkbox shrinks a little while a press is held, on its box or on its label", async ({
    browser,
    hydrated,
  }) => {
    const component = "Checkbox";
    await focusOn(browser, checkboxLooksSectionId, component);
    const page = playwrightPage(hydrated);
    const { section, gift } = partsOf(page);
    const width = async () => (await gift.boundingBox())?.width ?? 0;
    const label = section.getByText(checkboxLooksNames.wrap, { exact: true });
    const atRest = await width();
    const still = { image: "press-held", parts: [gift] };
    await caption(browser, component, "押す前：箱は元の大きさ。", still);

    for (const [part, name] of [
      [gift, "箱"],
      [label, "ラベル"],
    ] as const) {
      const ticked = await gift.isChecked();
      await part.hover();
      await page.mouse.down();
      await expect.poll(async () => (await width()) / atRest).toBeCloseTo(0.95, 3);
      expect(await gift.isChecked()).toBe(ticked);
      const held = `${name}を押している間：箱が少し小さい。`;
      await caption(browser, component, held, still);
      await page.mouse.up();
      await expect.poll(width).toBeCloseTo(atRest, 3);
      expect(await gift.isChecked()).toBe(!ticked);
    }
    await caption(browser, component, "離した後：箱が元の大きさに戻った。", still);
  });

  test("a checkbox and a mark alone take each setting of their looks", async ({
    browser,
    hydrated,
  }) => {
    const component = "Checkbox and Checkbox.Indicator";
    await focusOn(browser, checkboxLooksSectionId, component);
    const { section, gift, mark, message, press } = partsOf(playwrightPage(hydrated));
    const flip = (name: (typeof checkboxLooks)[number]) => press(name, gift);
    const root = section.getByTitle(checkboxLooksNames.root, { exact: true });
    const icons = [root.locator("svg"), mark.locator("svg")];
    const drawn = () =>
      Promise.all(icons.map((icon) => icon.locator("path").first().getAttribute("d")));
    const colours = () => Promise.all(icons.map((icon) => styleOf(icon, "color")));
    const corners = () =>
      Promise.all([gift, mark].map((part) => styleOf(part, "border-top-left-radius")));
    const widths = () =>
      Promise.all(
        [gift, mark].map(async (part) => Number.parseFloat(await styleOf(part, "width"))),
      );

    expect(await gift.isChecked()).toBe(true);
    await caption(browser, component, "変える前：角の丸いチェックが 2 つ。");
    const ticks = await drawn();
    await flip("Tick the mark partly");
    await expect.poll(async () => (await drawn())[1]).not.toBe(ticks[1]);
    expect((await drawn())[0]).toBe(ticks[0]);
    await caption(browser, component, "印のチェックが横線に変わった。");
    await flip("Tick the mark partly");
    await expect.poll(drawn).toEqual(ticks);
    await flip("Draw a star");
    await expect.poll(async () => (await drawn()).filter((now) => ticks.includes(now))).toEqual([]);
    const plain = await colours();
    await flip("Make the star yellow");
    await expect
      .poll(async () => (await colours()).filter((now) => plain.includes(now)))
      .toEqual([]);
    await caption(browser, component, "どちらのチェックも黄色い星に変わった。");

    expect(await corners()).not.toContain("0px");
    const [smallBox, smallMark] = await widths();
    await flip("Square them");
    await expect.poll(corners).toEqual(["0px", "0px"]);
    await flip("Grow them");
    await expect
      .poll(async () => {
        const [boxWidth, markWidth] = await widths();
        return [boxWidth > smallBox, markWidth > smallMark];
      })
      .toEqual([true, true]);
    await caption(browser, component, "角が四角くなり、箱が大きくなった。");

    const look = async () => [
      await styleOf(gift, "border-top-color"),
      await styleOf(gift, "outline-color"),
      await styleOf(gift, "background-color"),
    ];
    const calm = await look();
    await flip("Say the paper is gone");
    await expect.poll(() => message("We are out of paper").isVisible()).toBe(true);
    await expect.poll(look).not.toEqual(calm);
    await caption(browser, component, "エラー：文が出て、箱もエラーの色になった。");
    await flip("Keep the error off its box");
    await expect.poll(look).toEqual(calm);
    expect(await message("We are out of paper").isVisible()).toBe(true);
    await caption(browser, component, "エラー：文は残り、箱の色だけ元に戻った。");

    const strength = () => styleOf(mark, "opacity");
    expect(await strength()).toBe("1");
    await flip("Turn the mark off");
    await expect.poll(async () => Number(await strength())).toBeLessThan(1);
    expect(await mark.getAttribute("data-checked")).not.toBeNull();
    await flip("Clear the mark");
    await expect.poll(() => mark.getAttribute("data-checked")).toBeNull();
    await caption(browser, component, "変えた後：印は無効で空になり、箱の星は残った。");
    expect(await gift.isChecked()).toBe(true);
  });

  test("a card for every topping is partly ticked until all are, a press on it ticks or clears them all, and a card of its own keeps what the user chose", async ({
    browser,
    hydrated,
  }) => {
    const component = "Checkbox.Card";
    await focusOn(browser, checkboxLooksSectionId, component);
    const { box, press, ticked } = partsOf(playwrightPage(hydrated));
    const every = box(checkboxLooksNames.every);
    const napkins = box(checkboxLooksNames.napkins);
    const state = () => every.getAttribute("aria-checked");
    await every.evaluate((node) => node.scrollIntoView({ block: "center" }));

    expect(await ticked(checkboxToppings)).toEqual(["Basil"]);
    expect(await state()).toBe("mixed");
    const drawn = () => every.locator("svg path").first().getAttribute("d");
    const dash = await drawn();
    const still = {
      image: "card-ticks-all",
      parts: [every, ...checkboxToppings.map(box)],
    };
    await caption(browser, component, "押す前：1 つだけ選んであるので、カードは横線。", still);
    await every.click();
    await expect.poll(() => ticked(checkboxToppings)).toEqual([...checkboxToppings]);
    expect(await state()).toBe("true");
    expect(await drawn()).not.toBe(dash);
    await caption(browser, component, "押した後：3 つすべてにチェックが付いた。", still);
    await box("Olives").click();
    await expect.poll(state).toBe("mixed");
    await box("Olives").click();
    await expect.poll(state).toBe("true");
    await every.click();
    await expect.poll(() => ticked(checkboxToppings)).toEqual([]);
    expect(await state()).toBe("false");
    await caption(browser, component, "もう一度押すと、すべて外れた。");

    expect(await napkins.getAttribute("aria-checked")).toBe("true");
    await napkins.click();
    await expect.poll(() => napkins.getAttribute("aria-checked")).toBe("false");
    await caption(browser, component, "最初から付いていた紙ナプキンが、押すと外れた。");

    const cards = [every, napkins];
    const lines = () => Promise.all(cards.map((card) => styleOf(card, "border-top-width")));
    const corners = () => Promise.all(cards.map((card) => styleOf(card, "border-top-left-radius")));
    expect(await lines()).not.toContain("0px");
    expect(await corners()).not.toContain("0px");
    await press("Take the lines off the cards", every);
    await expect.poll(lines).toEqual(["0px", "0px"]);
    await press("Square them", every);
    await expect.poll(corners).toEqual(["0px", "0px"]);
    await caption(browser, component, "カードの線が消え、角が四角くなった。");
  });

  test("a group sends its values with the form, joined as it is told, and each setting reaches its boxes", async ({
    browser,
    hydrated,
  }) => {
    const component = "Checkbox.Group";
    await focusOn(browser, checkboxLooksSectionId, component);
    const { section, box, press, ticked } = partsOf(playwrightPage(hydrated));
    const names = checkboxToppings.map((topping) => `${topping} on top`);
    const [basil, , onion] = names;
    const group = section.getByRole("group", { name: checkboxLooksNames.group, exact: true });
    const send = section.getByRole("button", { name: checkboxLooksNames.send, exact: true });
    const sent = () => section.getByRole("status", { name: "Sent", exact: true }).textContent();
    const flip = (name: (typeof checkboxGroupSettings)[number]) => press(name, group);
    await group.evaluate((node) => node.scrollIntoView({ block: "center" }));

    expect(await group.getAttribute("id")).toBe(checkboxLooksNames.groupId);
    expect(await section.locator(`#${checkboxLooksNames.hidden}`).getAttribute("type")).toBe(
      "hidden",
    );
    expect(
      await section
        .getByTitle(checkboxLooksNames.groupRoot, { exact: true })
        .getByRole("checkbox")
        .count(),
    ).toBe(names.length);
    await send.click();
    await expect.poll(sent).toBe("Basil, Olives");
    await caption(browser, component, "送信：2 つの値がカンマ区切りで届いた。");
    await flip("Join them with a slash");
    await send.click();
    await expect.poll(sent).toBe("Basil / Olives");
    await caption(browser, component, "送信：区切りがスラッシュに変わった。");

    await flip("Lock the toppings");
    await box(onion).click();
    await expect.poll(() => ticked(names)).toEqual(names.slice(0, 2));
    await caption(browser, component, "読み取り専用：Onion を押しても付かない。");
    await flip("Lock the toppings");
    await box(onion).click();
    await expect.poll(() => ticked(names)).toEqual(names);
    await caption(browser, component, "解除した後：Onion を押すと付いた。");

    const width = async () => Number.parseFloat(await styleOf(box(basil), "width"));
    const small = await width();
    await flip("Enlarge the toppings");
    await expect.poll(width).toBeGreaterThan(small);
    await caption(browser, component, "グループの箱がすべて大きくなった。");
    expect(await box(basil).isDisabled()).toBe(false);
    await flip("Turn the toppings off");
    for (const name of names) await expect.poll(() => box(name).isDisabled()).toBe(true);
    await caption(browser, component, "無効：どの箱も押せない。");
  });
});
