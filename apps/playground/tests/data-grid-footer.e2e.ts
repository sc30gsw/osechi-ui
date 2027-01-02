import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { dataGridFooterId, dataGridFooterNames } from "#/src/sections/data-grid-footer-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/DataGridFooterSection.tsx"));

const component = "DataGrid";
const portals = [`#${dataGridFooterNames.sizes}`];

function driving(browser: Browser) {
  const page = playwrightPage(browser);
  const section = inSection(page, dataGridFooterId);
  const all = section.getByRole("group", { name: dataGridFooterNames.grid, exact: true });
  const served = section.getByRole("group", { name: dataGridFooterNames.server, exact: true });
  return {
    arrows: served.getByRole("navigation"),
    servedStatus: served.getByRole("status"),
    footer: all.locator(".osechi-DataGrid-footer"),
    grid: all.getByRole("table"),
    next: all.getByRole("button", { name: dataGridFooterNames.next, exact: true }),
    option: (name: string) =>
      inSection(page, dataGridFooterNames.sizes).getByRole("option", { name, exact: true }),
    pageOf: (number: string) => all.getByRole("button", { name: number, exact: true }),
    pages: all.getByRole("navigation"),
    rows: all.locator("tbody tr"),
    size: all.getByRole("combobox", { name: dataGridFooterNames.size, exact: true }),
    status: all.getByRole("status"),
    width: section.getByRole("combobox", { name: dataGridFooterNames.width, exact: true }),
  };
}

describe("The footer of DataGrid in a freshly hydrated page", () => {
  test("a page number shows its rows, and another size shows more of them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridFooterId, component, portals);
    const { arrows, footer, grid, option, pageOf, pages, rows, servedStatus, size, status } =
      driving(hydrated);
    const kinds = "footer-kinds";
    await caption(browser, component, "ふつうのフッター。", {
      image: kinds,
      parts: [status, pages, size],
    });
    await caption(browser, component, "長い文、矢印だけ、行数の選択なしのフッター。", {
      image: kinds,
      parts: [servedStatus, arrows],
    });
    const moved = { image: "footer-pages", parts: [status, pages, grid] };
    await caption(browser, component, "2 を押す前：43 人のうち 1 から 5 人目。", moved);
    await pageOf("2").click();
    await expect.poll(() => status.textContent()).toBe("6–10 of 43");
    await caption(browser, component, "2 を押した後：6 から 10 人目。", moved);

    const resized = { image: "footer-size", parts: [size, status] };
    await caption(browser, component, "25 を選ぶ前：1 ページに 5 人。", resized);
    await size.click();
    await expect.poll(() => option("25 / page").isVisible()).toBe(true);
    await caption(browser, component, "行数の一覧を開いた。", {
      image: "footer-size",
      parts: [size, status, option("25 / page")],
    });
    await option("25 / page").click();
    await expect.poll(() => rows.count()).toBe(25);
    await expect.poll(() => status.textContent()).toBe("1–25 of 43");
    await status.scrollIntoViewIfNeeded();
    await caption(browser, component, "25 を選んだ後：1 ページに 25 人。", resized);

    const onePage = "footer-all-rows";
    await caption(browser, component, "50 を選ぶ前：2 ページある。", {
      image: onePage,
      parts: [status, pages],
    });
    await size.click();
    await option("50 / page").click();
    await expect.poll(() => status.textContent()).toBe("43 rows");
    await expect.poll(() => pages.count()).toBe(0);
    await expect.poll(() => option("50 / page").isVisible()).toBe(false);
    await status.scrollIntoViewIfNeeded();
    await caption(browser, component, "50 を選んだ後：1 ページに収まり、番号が消える。", {
      image: onePage,
      parts: [status, footer],
    });
  });

  test("a grid as wide as a phone names the page in place of the numbers", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, dataGridFooterId, component, portals);
    const { next, pageOf, pages, size, status, width } = driving(hydrated);
    const narrowed = { image: "footer-narrow", parts: [status, size, pages] };
    await caption(browser, component, "狭める前：番号が並ぶ。", narrowed);
    await width.selectOption({ label: dataGridFooterNames.narrow });
    await expect.poll(() => pageOf("2").isVisible()).toBe(false);
    await next.click();
    await expect.poll(() => pages.textContent()).toContain("Page 2 of 9");
    await caption(browser, component, "狭めた後：番号の代わりに、何ページ目かを書く。", narrowed);
  });
});
