import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  selectNames,
  selectPortals,
  selectSectionId,
  type selectToggles,
} from "#/src/sections/select-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { still } from "#/tests/support/still.ts";

const test = base.extend(showsOnly("../src/sections/SelectSection.tsx"));

const component = "Select";
const portals = Object.values(selectPortals).map((id) => `#${id}`);

describe("the selects of the playground", () => {
  test("a press on an option reaches the app and stays only when the app takes it, and each setting changes the field", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, selectSectionId);
    const field = section.getByRole("combobox", { name: selectNames.live, exact: true });
    const option = (name: string) =>
      inSection(page, selectPortals.live).getByRole("option", { name, exact: true });
    const asked = section.getByRole("status");
    const press = (name: (typeof selectToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const isOpen = () => field.getAttribute("aria-expanded");
    const choose = async (name: string) => {
      await field.click();
      await option(name).click();
      await expect.poll(isOpen).toBe("false");
    };

    await caption(browser, component, "押す前：アプリが渡した Osaka が欄に出ている。");
    expect(await field.inputValue()).toBe("Osaka");
    await field.click();
    await expect.poll(() => option("Osaka").getAttribute("aria-selected")).toBe("true");
    await caption(
      browser,
      component,
      "候補を押す前：一覧が欄の下に開き、Osaka に印が付いている。",
      still("chooses-a-city", field, option("Kyoto")),
    );
    await option("Kyoto").click();
    await expect.poll(() => asked.textContent()).toBe("Kyoto");
    await expect.poll(() => field.inputValue()).toBe("Kyoto");
    await expect.poll(isOpen).toBe("false");
    await caption(
      browser,
      component,
      "Kyoto を押した後：一覧が閉じ、欄が Kyoto に変わった。",
      still("chooses-a-city", field),
    );

    await caption(
      browser,
      component,
      "断る設定がオフ、選ぶ前：欄は Kyoto。",
      still("the-app-refuses", field, asked),
    );
    await press("Refuse the city");
    await choose("Tokyo");
    expect(await asked.textContent()).toBe("Tokyo");
    expect(await field.inputValue()).toBe("Kyoto");
    await caption(
      browser,
      component,
      "断る設定がオンで Tokyo を選んだ後：アプリには届くが、欄は Kyoto のまま。",
      still("the-app-refuses", field, asked),
    );
    await press("Refuse the city");

    await caption(browser, component, "外せない設定がオフ：選んだ候補をもう一度押す前。");
    await choose("Kyoto");
    await expect.poll(() => field.inputValue()).toBe("");
    await choose("Kyoto");
    await press("Keep the chosen city");
    await choose("Kyoto");
    expect(await field.inputValue()).toBe("Kyoto");
    await caption(browser, component, "外せない設定をオンにして押した後：Kyoto が残る。");
    await press("Keep the chosen city");

    await caption(
      browser,
      component,
      "消せる設定がオフ：右端は矢印だけ。",
      still("clears-the-value", field),
    );
    await press("Let the city be cleared");
    await caption(
      browser,
      component,
      "消せる設定がオン：矢印の横に×ボタンが出た。",
      still("clears-the-value", field),
    );
    await section.locator(".osechi-InputClearButton-root").click();
    await expect.poll(() => field.inputValue()).toBe("");
    expect(await isOpen()).toBe("false");
    await caption(
      browser,
      component,
      "×ボタンを押した後：欄が空になり、一覧は閉じたまま。",
      still("clears-the-value", field),
    );
    await press("Let the city be cleared");
    await choose("Osaka");

    await caption(browser, component, "印を右に置く設定がオフ：印は名前の前に付く。");
    await press("Tick at the end");
    await field.click();
    const tickIsAfter = () =>
      option("Osaka").evaluate((element) => element.lastElementChild?.localName === "svg");
    await expect.poll(tickIsAfter).toBe(true);
    await caption(browser, component, "印を右に置く設定をオンにした後：印が右端に付く。");
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe("false");
    await press("Tick at the end");

    await caption(browser, component, "読むだけの設定がオフ：押すと一覧が開く。");
    await press("Only show the city");
    await field.click();
    expect(await isOpen()).toBe("false");
    await caption(browser, component, "読むだけの設定をオンにした後：押しても開かない。");
    await press("Only show the city");

    await caption(browser, component, "無効にする前。", still("turns-off", field));
    await press("Turn the field off");
    await expect.poll(() => field.isDisabled()).toBe(true);
    await caption(
      browser,
      component,
      "無効にした後：欄が薄くなり、押せない。",
      still("turns-off", field),
    );
    await press("Turn the field off");

    await caption(browser, component, "間違いを出す前。", still("shows-an-error", field));
    await press("Show what is wrong");
    await expect.poll(() => field.getAttribute("aria-invalid")).toBe("true");
    await caption(
      browser,
      component,
      "間違いを出した後：欄の線が赤くなり、下に文が出た。",
      still("shows-an-error", field),
    );
    await press("Show what is wrong");

    await caption(browser, component, "大きくする前：sm の欄。", still("grows", field));
    const height = () => field.evaluate((element) => element.getBoundingClientRect().height);
    const small = await height();
    await press("Enlarge the field");
    await expect.poll(height).toBeGreaterThan(small);
    await caption(
      browser,
      component,
      "大きくした後：xl の欄。文字と矢印も大きい。",
      still("grows", field),
    );
  });

  test("typing finds an option, the keys choose it, and a store changes the value from outside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, selectSectionId);
    const field = section.getByRole("combobox", { name: selectNames.search, exact: true });
    const list = inSection(page, selectPortals.search);
    const names = () => list.getByRole("option").allTextContents();

    await caption(browser, component, "打つ前：空港の欄。", still("finds-by-typing", field));
    await field.click();
    await expect.poll(async () => (await names()).length).toBe(6);
    await field.fill("na");
    await expect.poll(names).toEqual(["Narita", "Naha"]);
    await caption(
      browser,
      component,
      "na と打った後：na を含む 2 つだけが残る。",
      still("finds-by-typing", field, list.getByRole("listbox")),
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(() => field.inputValue()).toBe("Narita");
    await caption(
      browser,
      component,
      "下矢印と Enter の後：Narita が選ばれた。",
      still("finds-by-typing", field),
    );

    await field.fill("zz");
    await expect
      .poll(() => list.getByText("No airport has that name", { exact: true }).isVisible())
      .toBe(true);
    await caption(browser, component, "どの空港にもない文字を打つと、文が出る。");
    await field.blur();
    await expect.poll(() => field.inputValue()).toBe("Narita");
    await caption(browser, component, "欄から離れると、Narita に戻る。");

    await section.getByRole("button", { name: "Fly from Kansai", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("Kansai");
    await caption(browser, component, "外のボタンを押した後：アプリが Kansai に変えた。");
  });

  test("the form sends the chosen value under the name, and the page from the server shows it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, selectSectionId);
    const field = section.getByRole("combobox", { name: selectNames.form, exact: true });
    const sent = () =>
      section.locator("form").evaluate((form) => new FormData(form as HTMLFormElement).get("meal"));

    expect(await field.inputValue()).toBe("Bento");
    expect(await sent()).toBe("Bento");
    await caption(browser, component, "選ぶ前：送る値は Bento。", still("sends-the-value", field));
    await field.click();
    await inSection(page, selectPortals.form)
      .getByRole("option", { name: "Soba", exact: true })
      .click();
    await expect.poll(sent).toBe("Soba");
    await caption(
      browser,
      component,
      "Soba を選んだ後：送る値は Soba。",
      still("sends-the-value", field),
    );
  });
});
