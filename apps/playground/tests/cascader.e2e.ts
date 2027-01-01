import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  cascaderNames,
  cascaderPortals,
  cascaderSectionId,
  type cascaderToggles,
} from "#/src/sections/cascader-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { still, toTheMiddle } from "#/tests/support/still.ts";

const test = base.extend(showsOnly("../src/sections/CascaderSection.tsx"));

const component = "Cascader";
const portals = Object.values(cascaderPortals).map((id) => `#${id}`);

const labels = {
  before: "操作の前: Shibuya までの道筋が選ばれ、一覧は閉じています。",
  after: "Yokohama を選んだ後: 欄の道筋が変わり、一覧は開いたままです。",
} as const;

const shibuya = "Kanto / Tokyo-to / Shibuya";
const yokohama = "Kanto / Kanagawa / Yokohama";

describe("the cascaders of the playground", () => {
  test("each press opens the next column, the last one chooses, and the app can refuse", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, cascaderSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, cascaderSectionId);
    const field = section.getByRole("combobox", { name: cascaderNames.live, exact: true });
    const list = inSection(page, cascaderPortals.live);
    const dropdown = list.locator(".osechi-Cascader-dropdown");
    await toTheMiddle(field);
    const columns = () =>
      list
        .getByRole("listbox")
        .evaluateAll((lists) =>
          lists.map((each) =>
            [...each.querySelectorAll("[role=option]")].map((option) => option.textContent),
          ),
        );
    const take = (name: string) => list.getByRole("option", { name, exact: true }).click();
    const press = (name: (typeof cascaderToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const asked = section.getByRole("status", { name: "Area asked for", exact: true });
    const shown = () => field.inputValue();

    await caption(browser, component, labels.before, still("chooses-by-pressing", field));
    expect(await shown()).toBe(shibuya);
    await field.click();
    await expect.poll(columns).toEqual([
      ["Kanto", "Kansai-chiho", "Abroad"],
      ["Tokyo-to", "Kanagawa"],
      ["Shibuya", "Ueno"],
    ]);
    await caption(
      browser,
      component,
      "欄を押すと、選ばれた道筋の列が 3 つ並んで開きます。",
      still("chooses-by-pressing", field, dropdown),
    );
    await take("Kanagawa");
    await expect.poll(async () => (await columns())[2]).toEqual(["Yokohama"]);
    expect(await shown()).toBe(shibuya);
    await caption(browser, component, "Kanagawa を押すと、次の列だけが変わります。");
    await take("Yokohama");
    await expect.poll(shown).toBe(yokohama);
    await caption(browser, component, labels.after, still("chooses-by-pressing", field, dropdown));
    await page.keyboard.press("Escape");

    await press("Refuse the area");
    await caption(
      browser,
      component,
      "断る設定をオンにして、Abroad を押す前。",
      still("the-app-refuses", field, asked),
    );
    await field.click();
    await take("Abroad");
    await expect.poll(() => asked.textContent()).toBe("abroad");
    expect(await shown()).toBe(yokohama);
    await page.keyboard.press("Escape");
    await caption(
      browser,
      component,
      "Abroad を押した後: アプリに届きますが、欄は変わりません。",
      still("the-app-refuses", field, asked),
    );
    await press("Refuse the area");

    await press("Choose any level");
    await press("Close once chosen");
    await field.click();
    await caption(
      browser,
      component,
      "途中の段も選べる設定で、Kansai-chiho を押す前。",
      still("chooses-any-level", field, dropdown),
    );
    await take("Kansai-chiho");
    await expect.poll(shown).toBe("Kansai-chiho");
    await caption(
      browser,
      component,
      "Kansai-chiho を押した後: その段だけで選べます。",
      still("chooses-any-level", field, dropdown),
    );
    await caption(
      browser,
      component,
      "選ぶと閉じる設定で、Kobe を押す前。",
      still("closes-once-chosen", field, dropdown),
    );
    await take("Kobe");
    await expect.poll(() => field.getAttribute("aria-expanded")).toBe("false");
    await caption(
      browser,
      component,
      "Kobe を押した後: 一覧が閉じます。",
      still("closes-once-chosen", field),
    );
    await press("Keep the area chosen");
    await field.click();
    await take("Kobe");
    await expect.poll(() => field.getAttribute("aria-expanded")).toBe("false");
    expect(await shown()).toBe("Kansai-chiho / Kobe");
    await caption(
      browser,
      component,
      "外せない設定をオン: Kobe をもう一度押しても残ります。",
      still("clears-the-path", field),
    );
    await press("Let the area be cleared");
    await section.locator('[title="Clear the area"]').click();
    await expect.poll(shown).toBe("");
    await caption(
      browser,
      component,
      "消せる設定をオン: クリアボタンで欄が空になります。",
      still("clears-the-path", field),
    );
  });

  test("the keys go through the columns, the pointer opens them, and few of them are shown", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, cascaderSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, cascaderSectionId);
    const field = section.getByRole("combobox", { name: cascaderNames.live, exact: true });
    const list = inSection(page, cascaderPortals.live);
    const dropdown = list.locator(".osechi-Cascader-dropdown");
    await toTheMiddle(field);
    const press = (name: (typeof cascaderToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const marked = () => list.locator("[data-combobox-selected]").allTextContents();
    const count = () => list.getByRole("listbox").count();
    const shown = () => field.inputValue();

    await caption(
      browser,
      component,
      "操作の前: 欄にフォーカスを入れます。",
      still("goes-by-the-keys", field),
    );
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(marked).toEqual(["Shibuya"]);
    await page.keyboard.press("ArrowLeft");
    await expect.poll(marked).toEqual(["Tokyo-to"]);
    await caption(
      browser,
      component,
      "左矢印キーの後: 1 つ前の列に戻ります。",
      still("goes-by-the-keys", field, dropdown),
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await expect.poll(marked).toEqual(["Yokohama"]);
    await page.keyboard.press("Enter");
    await expect.poll(shown).toBe(yokohama);
    await caption(
      browser,
      component,
      "下、右、Enter の後: Yokohama に変わりました。",
      still("goes-by-the-keys", field, dropdown),
    );
    await page.keyboard.press("Escape");

    await press("Open columns on hover");
    await field.click();
    await list.getByRole("option", { name: "Abroad", exact: true }).hover();
    await expect.poll(count).toBe(1);
    await caption(
      browser,
      component,
      "ポインターで開く設定で、Kansai-chiho に乗せる前。",
      still("opens-on-hover", field, dropdown),
    );
    await list.getByRole("option", { name: "Kansai-chiho", exact: true }).hover();
    await expect.poll(count).toBe(2);
    await caption(
      browser,
      component,
      "乗せた後: 押さなくても、次の列が開きます。",
      still("opens-on-hover", field, dropdown),
    );
    await page.keyboard.press("Escape");
    await press("Open columns on hover");

    await press("Show two columns at most");
    await field.click();
    await expect.poll(count).toBe(2);
    await caption(
      browser,
      component,
      "2 列までの設定をオン: 後ろの 2 列だけが出ます。",
      still("shows-few-columns", dropdown),
    );
    await list.getByRole("button", { name: "Show previous levels", exact: true }).click();
    await expect
      .poll(() => list.getByRole("option", { name: "Kansai-chiho", exact: true }).count())
      .toBe(1);
    await caption(
      browser,
      component,
      "前の列を出すボタンの後: 最初の列に戻れます。",
      still("shows-few-columns", dropdown),
    );
    await page.keyboard.press("Escape");

    await toTheMiddle(field);
    await field.click();
    await caption(
      browser,
      component,
      "設定がオフ: 段ごとの列が並びます。",
      still("shows-whole-paths", field, dropdown),
    );
    await page.keyboard.press("Escape");
    await press("Show whole paths");
    await toTheMiddle(field);
    await field.click();
    await expect
      .poll(() => list.getByRole("option", { name: shibuya, exact: true }).count())
      .toBe(1);
    await caption(
      browser,
      component,
      "列にしない設定をオン: 道筋がまるごと並ぶ一覧になります。",
      still("shows-whole-paths", field, dropdown),
    );
  });

  test("typing finds a path, and a form sends the values of one", async ({ browser, hydrated }) => {
    await focusOn(browser, cascaderSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, cascaderSectionId);
    const field = section.getByRole("combobox", { name: cascaderNames.search, exact: true });
    const list = inSection(page, cascaderPortals.search);
    const dropdown = list.locator(".osechi-Cascader-dropdown");
    await toTheMiddle(field);
    const names = () => list.getByRole("option").allTextContents();

    await caption(browser, component, "操作の前: 棚の欄は空です。", still("finds-a-path", field));
    await field.pressSequentially("book");
    await expect.poll(names).toEqual(["Books > Novels", "Books > Maps"]);
    await caption(
      browser,
      component,
      "book と打った後: その文字を含む道筋だけが並びます。",
      still("finds-a-path", field, dropdown),
    );
    await list.getByRole("option", { name: "Books > Maps", exact: true }).click();
    await expect.poll(() => field.inputValue()).toBe("Books > Maps");
    await caption(
      browser,
      component,
      "Maps を選んだ後: 欄に道筋が入ります。",
      still("finds-a-path", field),
    );
    await page.keyboard.press("Escape");

    const department = section.getByRole("combobox", { name: cascaderNames.form, exact: true });
    const sent = () =>
      section
        .locator("form")
        .evaluate((form) => new FormData(form as HTMLFormElement).get("department"));
    expect(await department.inputValue()).toBe("web in design");
    expect(await sent()).toBe("design,web");
    await toTheMiddle(department);
    await caption(
      browser,
      component,
      "PRINT を選ぶ前: 送る値は「design,web」です。",
      still("sends-the-department", department),
    );
    await department.click();
    await inSection(page, cascaderPortals.form)
      .getByRole("option", { name: "PRINT", exact: true })
      .click();
    await expect.poll(sent).toBe("design,print");
    await expect.poll(() => department.inputValue()).toBe("print in design");
    await caption(
      browser,
      component,
      "PRINT を選んだ後: 送る値は「design,print」です。",
      still("sends-the-department", department),
    );
  });
});
