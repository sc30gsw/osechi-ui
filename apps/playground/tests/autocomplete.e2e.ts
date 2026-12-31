import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  autocompleteNames,
  autocompletePortals,
  autocompleteSectionId,
  type autocompleteToggles,
} from "#/src/sections/autocomplete-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { still } from "#/tests/support/still.ts";

const test = base.extend(showsOnly("../src/sections/AutocompleteSection.tsx"));

const component = "Autocomplete";
const portals = Object.values(autocompletePortals).map((id) => `#${id}`);

describe("the autocompletes of the playground", () => {
  test("a text typed or taken from the list reaches the app and stays only when the app takes it, and each setting changes the field", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, autocompleteSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, autocompleteSectionId);
    const field = section.getByRole("combobox", { name: autocompleteNames.live, exact: true });
    const toTheMiddle = () => field.evaluate((node) => node.scrollIntoView({ block: "center" }));
    await toTheMiddle();
    const list = inSection(page, autocompletePortals.live);
    const names = () => list.getByRole("option").allTextContents();
    const asked = section.getByRole("status", { name: "Asked for", exact: true });
    const press = async (name: (typeof autocompleteToggles)[number]) => {
      await section.getByRole("button", { name, exact: true }).click();
      await toTheMiddle();
    };
    const isOpen = () => field.getAttribute("aria-expanded");

    await caption(
      browser,
      component,
      "打つ前：アプリが渡した Hakone が欄に出ている。",
      still("writes-the-option", field),
    );
    await field.click();
    await expect.poll(names).toEqual(["Hakone"]);
    await field.fill("ha");
    await expect.poll(names).toEqual(["Hakone", "Hakuba"]);
    await caption(
      browser,
      component,
      "ha と打つと、その文字を含む町が並ぶ。",
      still("writes-the-option", field, list.getByRole("listbox")),
    );
    await list.getByRole("option", { name: "Hakuba", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("Hakuba");
    await expect.poll(() => asked.textContent()).toBe("Hakuba");
    await expect.poll(isOpen).toBe("false");
    await caption(
      browser,
      component,
      "Hakuba を押した後：その名前が欄に入った。",
      still("writes-the-option", field),
    );

    await field.fill("My village");
    await expect.poll(() => list.getByRole("option").count()).toBe(0);
    await field.blur();
    expect(await field.inputValue()).toBe("My village");
    await caption(browser, component, "一覧にない文字も、そのまま残る。");

    await caption(
      browser,
      component,
      "断る設定がオフ：打つ前。",
      still("the-app-refuses-the-text", field, asked),
    );
    await press("Refuse the town");
    await field.press("End");
    await field.pressSequentially("s");
    await expect.poll(() => asked.textContent()).toBe("My villages");
    await expect.poll(() => field.inputValue()).toBe("My village");
    await caption(
      browser,
      component,
      "断る設定をオンにして s を打った後：アプリには届くが、欄は変わらない。",
      still("the-app-refuses-the-text", field, asked),
    );
    await press("Refuse the town");

    await caption(
      browser,
      component,
      "消せる設定がオフ：ボタンはない。",
      still("clears-the-text", field),
    );
    await press("Let the town be cleared");
    await caption(
      browser,
      component,
      "消せる設定がオン：右端に×ボタンが出た。",
      still("clears-the-text", field),
    );
    await section.locator(".osechi-InputClearButton-root").click();
    await expect.poll(() => field.inputValue()).toBe("");
    await caption(
      browser,
      component,
      "×ボタンを押した後：欄が空になった。",
      still("clears-the-text", field),
    );
    await press("Let the town be cleared");

    await caption(browser, component, "最初の候補を選ぶ設定がオフ：打っても、どれも選ばれない。");
    await press("Mark the first town");
    await field.fill("ka");
    await expect
      .poll(() => list.locator("[data-combobox-selected]").allTextContents())
      .toEqual(["Karuizawa"]);
    await caption(browser, component, "最初の候補を選ぶ設定がオンで打った後：先頭に色が付く。");
    await page.keyboard.press("Enter");
    await expect.poll(() => field.inputValue()).toBe("Karuizawa");
    await press("Mark the first town");

    await caption(browser, component, "読むだけの設定がオフ：押すと一覧が開く。");
    await press("Only show the town");
    await field.click();
    expect(await isOpen()).toBe("false");
    await caption(browser, component, "読むだけの設定をオンにした後：押しても開かない。");
    await press("Only show the town");

    await caption(browser, component, "無効にする前。");
    await press("Turn the town off");
    await expect.poll(() => field.isDisabled()).toBe(true);
    await caption(browser, component, "無効にした後：欄が薄くなり、押せない。");
    await press("Turn the town off");

    await caption(browser, component, "間違いを出す前。");
    await press("Show what is wrong with the town");
    await expect.poll(() => field.getAttribute("aria-invalid")).toBe("true");
    await caption(browser, component, "間違いを出した後：欄の線が赤くなり、下に文が出た。");
    await press("Show what is wrong with the town");

    await caption(browser, component, "大きくする前：sm の欄。");
    const height = () => field.evaluate((element) => element.getBoundingClientRect().height);
    const small = await height();
    await press("Enlarge the town");
    await expect.poll(height).toBeGreaterThan(small);
    await caption(browser, component, "大きくした後：xl の欄。");
  });

  test("the keys take an option, and a store writes the text from outside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, autocompleteSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, autocompleteSectionId);
    const field = section.getByRole("combobox", { name: autocompleteNames.store, exact: true });
    await field.evaluate((node) => node.scrollIntoView({ block: "center" }));

    await caption(browser, component, "打つ前：通りの欄は空。", still("takes-by-the-keys", field));
    await field.fill("street");
    await expect
      .poll(() => inSection(page, autocompletePortals.store).getByRole("option").count())
      .toBe(3);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(() => field.inputValue()).toBe("Matsu street");
    await expect
      .poll(() =>
        section.getByRole("status", { name: "Pressed street", exact: true }).textContent(),
      )
      .toBe("Matsu street");
    await caption(
      browser,
      component,
      "下矢印 2 回と Enter の後：Matsu street が入った。",
      still("takes-by-the-keys", field),
    );

    await section.getByRole("button", { name: "Write my street", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("Take street 3");
    await caption(browser, component, "外のボタンを押した後：アプリの文字に変わった。");

    const names = () =>
      inSection(page, autocompletePortals.store).getByRole("option").allTextContents();
    const press = (name: (typeof autocompleteToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    await press("Find a street by its start");
    await press("Write the streets with a number");
    await field.fill("Ma");
    await expect.poll(names).toEqual(["2. Matsu street"]);
    await caption(browser, component, "アプリの探し方に変えた後：Ma で始まる通りだけが残る。");

    await press("Keep the streets shut on focus");
    await field.focus();
    expect(await field.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, component, "フォーカスで開かない設定にした後：一覧は閉じたまま。");
  });

  test("the form sends the text under the name, and the page from the server shows it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, autocompleteSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, autocompleteSectionId);
    const field = section.getByRole("combobox", { name: autocompleteNames.form, exact: true });
    await field.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const sent = () =>
      section.locator("form").evaluate((form) => new FormData(form as HTMLFormElement).get("dish"));

    expect(await field.inputValue()).toBe("Udon");
    expect(await sent()).toBe("Udon");
    await caption(browser, component, "打つ前：送る値は Udon。", still("sends-the-text", field));
    await field.fill("Oden");
    await expect.poll(sent).toBe("Oden");
    await caption(
      browser,
      component,
      "一覧にない Oden を打った後：送る値も Oden。",
      still("sends-the-text", field),
    );
  });
});
