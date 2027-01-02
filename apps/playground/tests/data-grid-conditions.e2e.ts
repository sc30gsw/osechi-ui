import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dataGridConditionsId,
  dataGridConditionsNames,
} from "#/src/sections/data-grid-conditions-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridConditionsSection.tsx"));

const component = "DataGrid";
const lists = [
  dataGridConditionsNames.names,
  dataGridConditionsNames.cities,
  dataGridConditionsNames.owings,
  dataGridConditionsNames.dollars,
  dataGridConditionsNames.oneCity,
].map((id) => `#${id}`);

function driving(browser: Browser) {
  const page = playwrightPage(browser);
  const section = inSection(page, dataGridConditionsId);
  const all = section.getByRole("group", { name: dataGridConditionsNames.grid, exact: true });
  const named = (name: string) => all.getByRole("button", { name, exact: true });
  const cities = inSection(page, dataGridConditionsNames.cities);
  const owings = inSection(page, dataGridConditionsNames.owings);
  const names = inSection(page, dataGridConditionsNames.names);
  return {
    cities: cities.getByRole("group", { name: dataGridConditionsNames.city, exact: true }),
    city: (name: string) => cities.getByRole("checkbox", { name }),
    clear: named(dataGridConditionsNames.clear),
    clearCity: named(dataGridConditionsNames.clearCity),
    cityChip: all.locator("[aria-haspopup]").nth(1),
    grid: all.getByRole("table"),
    nameChip: all.locator("[aria-haspopup]").nth(0),
    numberChip: all.locator("[aria-haspopup]").nth(2),
    number: owings.getByRole("spinbutton"),
    compareNumber: (name: string) => owings.getByText(name, { exact: true }),
    operator: (name: string) => names.getByRole("radio", { name, exact: true }),
    paid: named(dataGridConditionsNames.paid),
    rows: all.locator("tbody tr"),
    search: cities.getByRole("textbox"),
    size: section.getByRole("combobox", { name: dataGridConditionsNames.size, exact: true }),
    value: names.getByRole("textbox"),
  };
}

describe("The filter chips of DataGrid in a freshly hydrated page", () => {
  test("a chip of texts filters by what is typed and by the way to compare", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridConditionsId, component, lists);
    const { grid, nameChip, operator, rows, value } = driving(hydrated);
    const typed = { image: "conditions-text", parts: [nameChip, grid] };
    await caption(browser, component, "入力する前：12 人。", typed);
    await nameChip.click();
    await value.fill("1");
    await expect.poll(() => rows.count()).toBe(4);
    await caption(browser, component, "1 と入力した後：名前に 1 がある 4 人。", typed);

    const compared = {
      image: "conditions-operator",
      parts: [nameChip, operator("Ends with"), grid],
    };
    await caption(browser, component, "比べ方を選ぶ前：「含む」。", compared);
    await operator("Ends with").click();
    await expect.poll(() => rows.count()).toBe(2);
    await caption(browser, component, "「で終わる」を選んだ後：2 人。", compared);
  });

  test("a chip of numbers compares with the number typed, and shows the range of its column", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridConditionsId, component, lists);
    const { compareNumber, grid, number, numberChip, rows } = driving(hydrated);
    const typed = { image: "conditions-number", parts: [numberChip, grid] };
    await caption(browser, component, "数を入れる前：12 人。", typed);
    await numberChip.click();
    await expect.poll(() => number.getAttribute("placeholder")).toBe("0 – 407");
    await compareNumber("≥").click();
    await number.fill("300");
    await expect.poll(() => rows.count()).toBe(3);
    await caption(browser, component, "≥ と 300 を入れた後：3 人。", typed);
    await number.fill("-");
    await expect.poll(() => number.inputValue()).toBe("-");
    await expect.poll(() => rows.count()).toBe(3);
    await number.fill("-1");
    await expect.poll(() => rows.count()).toBe(12);
  });

  test("a chip of options holds several cities, its search leaves fewer, and one press clears all", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridConditionsId, component, lists);
    const { cities, city, cityChip, clear, clearCity, grid, paid, rows, search } =
      driving(hydrated);
    const chosen = { image: "conditions-select", parts: [cityChip, grid] };
    await caption(browser, component, "都市を選ぶ前：12 人。", chosen);
    await cityChip.click();
    await expect.poll(() => cities.isVisible()).toBe(true);
    await caption(browser, component, "一覧を開いた。都市ごとに人数が出る。", {
      image: "conditions-select",
      parts: [cityChip, cities],
    });
    await city("Leeds").click();
    await city("Osaka").click();
    await expect.poll(() => rows.count()).toBe(6);
    await caption(browser, component, "Leeds と Osaka を選んだ後：6 人。", chosen);
    const many = { image: "conditions-many", parts: [cityChip, cities] };
    await caption(browser, component, "3 つ目を選ぶ前：チップに名前が 2 つ。", many);
    await city("Lagos").click();
    await expect.poll(() => rows.count()).toBe(8);
    await caption(browser, component, "3 つ目を選んだ後：名前の代わりに数を出す。", many);

    const searched = { image: "conditions-search", parts: [search, cities] };
    await caption(browser, component, "探す前：都市が 5 つ。", searched);
    await search.fill("la");
    await expect.poll(() => city("Haifa").count()).toBe(0);
    await caption(browser, component, "la で探した後：Lagos だけ。", searched);
    await search.press("Escape");
    await expect.poll(() => cities.count()).toBe(0);

    const pressed = { image: "conditions-toggle", parts: [paid, grid] };
    await caption(browser, component, "Fee paid を押す前：6 人。", pressed);
    await paid.click();
    await expect.poll(() => paid.getAttribute("aria-pressed")).toBe("true");
    await caption(browser, component, "Fee paid を押した後：払った人だけ。", pressed);

    await caption(browser, component, "都市だけを消す前。", {
      image: "conditions-clear",
      parts: [cityChip, clearCity],
    });
    await clearCity.click();
    await expect.poll(() => rows.count()).toBe(4);
    await caption(browser, component, "都市だけを消した後：Fee paid は残る。", {
      image: "conditions-clear",
      parts: [cityChip, paid],
    });
    const cleared = { image: "conditions-clear-all", parts: [paid, grid] };
    await caption(browser, component, "すべて消す前：4 人。", {
      image: "conditions-clear-all",
      parts: [paid, grid, clear],
    });
    await clear.click();
    await expect.poll(() => rows.count()).toBe(12);
    await expect.poll(() => clear.count()).toBe(0);
    await caption(browser, component, "すべて消した後：12 人に戻り、ボタンも消える。", cleared);
  });

  test("a chip of one option closes at a choice, and a chip alone forgets what it held", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridConditionsId, component, lists);
    const page = playwrightPage(hydrated);
    const kinds = inSection(page, dataGridConditionsId).getByRole("group", {
      name: dataGridConditionsNames.kinds,
      exact: true,
    });
    await kinds.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const chip = (at: number) => kinds.locator("[aria-haspopup]").nth(at);
    const [owner, starts, oneCity] = [chip(0), chip(1), chip(2)];
    const closed = kinds.getByRole("button", { name: "Closed", exact: true });
    await caption(browser, component, "持ち主のチップは @ と値を出す。右端のチップは押せない。", {
      image: "conditions-kinds",
      parts: [owner, starts, oneCity, closed],
    });
    const atLeast = chip(3);
    const dollars = inSection(page, dataGridConditionsNames.dollars).getByRole("spinbutton");
    const priced = { image: "conditions-unit", parts: [atLeast, kinds.getByRole("table")] };
    await caption(browser, component, "数を入れる前：2 人。", priced);
    await atLeast.click();
    await dollars.fill("30");
    await expect.poll(() => kinds.locator("tbody tr").count()).toBe(1);
    await caption(browser, component, "30 を入れた後：チップは $30 と出し、1 人が残る。", priced);
    await dollars.fill("");
    await dollars.press("Escape");
    await expect.poll(() => kinds.locator("tbody tr").count()).toBe(2);
    const list = inSection(page, dataGridConditionsNames.oneCity);
    await oneCity.click();
    await caption(browser, component, "1 つだけ選ぶチップを開いた。人数は出さない。", {
      image: "conditions-kinds",
      parts: [owner, starts, oneCity, list.getByRole("radiogroup")],
    });
    const one = { image: "conditions-single", parts: [oneCity, kinds.getByRole("table")] };
    await caption(browser, component, "選ぶ前：一覧が開いている。", one);
    await list.getByRole("radio", { name: "Osaka", exact: true }).click();
    await expect.poll(() => list.getByRole("radiogroup").count()).toBe(0);
    await expect.poll(() => kinds.locator("tbody tr").count()).toBe(1);
    await caption(browser, component, "Osaka を選んだ後：一覧が閉じ、1 人が残る。", one);

    const forget = kinds.getByRole("button", { name: dataGridConditionsNames.owner, exact: true });
    await caption(browser, component, "× を押す前：持ち主は Ada。", {
      image: "conditions-alone",
      parts: [owner, forget],
    });
    await forget.click();
    await expect.poll(() => forget.count()).toBe(0);
    await caption(browser, component, "× を押した後：名前だけになる。", {
      image: "conditions-alone",
      parts: [owner],
    });
  });
});
