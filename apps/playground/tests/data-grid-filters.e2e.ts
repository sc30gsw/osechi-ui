import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  dataGridFiltersId,
  dataGridFiltersNames,
} from "#/src/sections/data-grid-filters-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridFiltersSection.tsx"));

const component = "DataGrid";

function driving(browser: Browser) {
  const section = inSection(playwrightPage(browser), dataGridFiltersId);
  const counts = section.getByRole("status", { name: dataGridFiltersNames.counts });
  return {
    grid: section.getByRole("table"),
    counts,
    counted: () => counts.textContent(),
    search: section.getByRole("textbox", { name: dataGridFiltersNames.search }),
    fuzzy: section.getByRole("checkbox", { name: dataGridFiltersNames.fuzzy }),
    city: section.getByRole("combobox", { name: dataGridFiltersNames.city }),
    least: section.getByRole("textbox", { name: dataGridFiltersNames.least }),
    nextPage: section.getByRole("button", { name: dataGridFiltersNames.nextPage }),
  };
}

describe("The filters of DataGrid in a freshly hydrated page", () => {
  test("a city and a least balance leave fewer people, and the first page comes back", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridFiltersId, component);
    const grid = driving(hydrated);
    await grid.nextPage.click();
    await expect.poll(grid.counted).toBe("12 of 12, page 2");
    const chosen = { image: "filter-city", parts: [grid.city, grid.counts, grid.grid] };
    await caption(browser, component, "選ぶ前：12 人の 2 ページ目。", chosen);
    await grid.city.selectOption("Osaka");
    await expect.poll(grid.counted).toBe("3 of 12, page 1");
    await caption(
      browser,
      component,
      "Osaka を選んだ後：3 人だけになり、1 ページ目に戻る。",
      chosen,
    );

    const least = { image: "filter-least", parts: [grid.least, grid.counts, grid.grid] };
    await caption(browser, component, "入れる前：Osaka の 3 人。", least);
    await grid.least.fill("200");
    await expect.poll(grid.counted).toBe("1 of 12, page 1");
    await caption(browser, component, "Least balance に 200：200 以上の 1 人が残る。", least);

    await grid.least.fill("90000");
    await expect.poll(grid.counted).toBe("0 of 12, page 1");
    await expect.poll(() => grid.city.inputValue()).toBe("Osaka");
  });

  test("a search looks in every column, and can leave letters out", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridFiltersId, component);
    const grid = driving(hydrated);
    const fuzzy = { image: "filter-fuzzy", parts: [grid.search, grid.fuzzy, grid.grid] };
    await grid.search.fill("oska");
    await expect.poll(grid.counted).toBe("0 of 12, page 1");
    await caption(browser, component, "oska で検索：合う人がいない。", fuzzy);
    await grid.fuzzy.check();
    await expect.poll(grid.counted).toBe("3 of 12, page 1");
    await caption(
      browser,
      component,
      "Letters can be left out を付けた後：Osaka の人が出る。",
      fuzzy,
    );
    await grid.search.fill("");
    await expect.poll(grid.counted).toBe("12 of 12, page 1");
    await caption(browser, component, "検索を消すと、全員が戻る。");
  });
});
