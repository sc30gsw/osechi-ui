import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  selectDetailsNames,
  selectDetailsPortals,
  selectDetailsSectionId,
  type selectDetailsToggles,
} from "#/src/sections/select-details-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SelectDetailsSection.tsx"));

const component = "Select";
const portals = Object.values(selectDetailsPortals).map((id) => `#${id}`);

type Part = keyof typeof selectDetailsNames;

function partOf(hydrated: Parameters<typeof playwrightPage>[0], part: Part) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, selectDetailsSectionId);
  const field = section.getByRole("combobox", { name: selectDetailsNames[part], exact: true });
  const list = inSection(page, selectDetailsPortals[part]);
  return {
    page,
    section,
    field,
    list,
    names: () => list.getByRole("option").allTextContents(),
    marked: () => list.locator("[data-combobox-selected]").allTextContents(),
    isOpen: () => field.getAttribute("aria-expanded"),
    press: (name: (typeof selectDetailsToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click(),
  };
}

describe("the details of the selects of the playground", () => {
  test("the settings of a searchable field change when it opens, what it finds and what it marks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectDetailsSectionId, component, portals);
    const { field, isOpen, marked, names, press } = partOf(hydrated, "text");

    await caption(browser, component, "フォーカスの設定を変える前：フォーカスすると一覧が開く。");
    await field.focus();
    await expect.poll(isOpen).toBe("true");
    await press("Stay shut on focus");
    await field.focus();
    expect(await isOpen()).toBe("false");
    await caption(browser, component, "フォーカスの設定を変えた後：一覧は閉じたまま。");
    await press("Stay shut on focus");

    await field.fill("cha");
    await expect.poll(names).toEqual(["Sencha", "Matcha", "Hojicha", "Genmaicha"]);
    await caption(browser, component, "数を絞る前：cha を含むお茶が 4 つ出る。");
    await press("Show two teas at most");
    await field.fill("ch");
    await expect.poll(names).toEqual(["Sencha", "Matcha"]);
    await caption(browser, component, "数を絞った後：お茶は 2 つまで。");
    await press("Show two teas at most");

    await press("Find by the first letters");
    await field.fill("ma");
    await expect.poll(names).toEqual(["Matcha"]);
    await caption(browser, component, "探し方を変えた後：ma で始まるお茶だけが出る。");
    await press("Find by the first letters");

    await press("Mark the first tea");
    await press("Take the marked tea on leaving");
    await field.fill("ho");
    await expect.poll(marked).toEqual(["Hojicha"]);
    await caption(browser, component, "印の設定を変えた後：最初のお茶に印が付く。");
    await field.blur();
    await expect.poll(() => field.inputValue()).toBe("Hojicha");
    await caption(browser, component, "欄を離れた後：印の付いたお茶が選ばれた。");
  });

  test("the settings of the look change the tick, the arrow, the clear button and the options", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectDetailsSectionId, component, portals);
    const { field, isOpen, list, names, page, press, section } = partOf(hydrated, "look");
    const ticks = () => list.locator("svg").count();
    const arrow = section
      .locator(".osechi-Select-root")
      .nth(Object.keys(selectDetailsNames).indexOf("look"))
      .locator(".osechi-ComboboxChevron-root");
    const shows = async () => {
      await field.click();
      await expect.poll(isOpen).toBe("true");
    };
    const shuts = async () => {
      await page.keyboard.press("Escape");
      await expect.poll(isOpen).toBe("false");
    };

    await shows();
    await expect.poll(ticks).toBe(1);
    await caption(browser, component, "変える前：選んだ器にチェックが付く。");
    await shuts();
    await press("Line the bowls up");
    await shows();
    await caption(browser, component, "そろえた後：名前の始まる位置が同じ。");
    await shuts();
    await press("Hide the tick");
    await shows();
    await expect.poll(ticks).toBe(0);
    await caption(browser, component, "チェックを隠した後：チェックがない。");
    await shuts();

    const colour = () => arrow.evaluate((element) => getComputedStyle(element).stroke);
    const plain = await colour();
    await press("Colour the arrow");
    await expect.poll(colour).not.toBe(plain);
    await caption(browser, component, "色を付けた後：矢印が赤い。");
    await press("Show only the clear button");
    await expect.poll(() => arrow.count()).toBe(0);
    await caption(browser, component, "消すボタンだけにした後：矢印がない。");

    await press("Write the bowls in my way");
    await shows();
    await expect.poll(names).toEqual(["Rice bowl", "Soup bowl, on the table", "Tea bowl"]);
    await caption(browser, component, "書き方を変えた後：アプリが選択肢を書く。");
    await list.getByRole("option").first().click();
    await expect.poll(() => field.inputValue()).toBe("Rice bowl");
  });

  test("a select that loads keeps its clear button beside the loader", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectDetailsSectionId, component, portals);
    const { field, press, section } = partOf(hydrated, "look");
    const look = section
      .locator(".osechi-Select-root")
      .nth(Object.keys(selectDetailsNames).indexOf("look"));
    const loader = look.locator(".osechi-Loader-root");
    const arrow = look.locator(".osechi-ComboboxChevron-root");
    const clear = look.locator(".osechi-InputClearButton-root");
    const clearWhileLoading = {
      image: "clear-while-loading",
      parts: [look.locator('[data-position="right"]'), field],
    };

    await caption(browser, component, "読み込む前：消すボタンと矢印が並ぶ。", clearWhileLoading);
    await press("Load the bowls");
    await expect.poll(() => loader.count()).toBe(1);
    expect(await arrow.count()).toBe(0);
    expect(await clear.count()).toBe(1);
    await caption(
      browser,
      component,
      "読み込み中：矢印の代わりに輪が出て、消すボタンは残る。",
      clearWhileLoading,
    );
    await clear.click();
    await expect.poll(() => field.inputValue()).toBe("");
    expect(await loader.count()).toBe(1);
    await caption(
      browser,
      component,
      "消すボタンを押した後：欄は空になり、輪は残る。",
      clearWhileLoading,
    );
  });

  test("the settings of a long list change its height and how it scrolls, and the app can hold it open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, selectDetailsSectionId, component, portals);
    const { field, isOpen, list, page, press } = partOf(hydrated, "long");
    const height = () =>
      list
        .getByRole("listbox")
        .evaluate((element) => element.closest("[data-scrollarea-viewport]")?.clientHeight);

    await field.click();
    await expect.poll(height).toBe(160);
    await caption(browser, component, "高さを変える前：席の一覧は 160 ピクセル。");
    await page.keyboard.press("Escape");
    await press("Show more seats");
    await field.click();
    await expect.poll(height).toBe(320);
    await caption(browser, component, "高さを変えた後：席の一覧は 320 ピクセル。");
    await page.keyboard.press("Escape");
    await press("Show more seats");

    await press("Move to a seat smoothly");
    await field.click();
    await page.keyboard.press("ArrowUp");
    await expect
      .poll(() => list.locator("[data-combobox-selected]").allTextContents())
      .toEqual(["Seat 40"]);
    await caption(browser, component, "動き方を変えた後：最後の席までなめらかに動く。");
    await page.keyboard.press("Escape");

    await press("Hold the seats open");
    await expect.poll(isOpen).toBe("true");
    await field.click();
    await page.keyboard.press("Escape");
    expect(await isOpen()).toBe("true");
    await caption(browser, component, "開いたままにした後：Escape を押しても閉じない。");
  });
});
