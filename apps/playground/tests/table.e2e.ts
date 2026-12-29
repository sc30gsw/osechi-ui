import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/TableSection.tsx"));

const component = "Table";
const clear = "rgba(0, 0, 0, 0)";
const yellow = "rgb(254, 240, 138)";
const blue = "rgb(191, 219, 254)";

describe("Table in a freshly hydrated page", () => {
  test("a table changes its look, its lines, its stripes and the fill of the row under the pointer", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "table", component);
    const section = inSection(playwrightPage(hydrated), "table");
    const table = section.getByTestId("table-live");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const lookOf = (selector: string, property: string, pseudo?: string) =>
      table.evaluate(
        (root, [path = "", name = "", part]) =>
          getComputedStyle(
            path === "" ? root : (root.querySelector(path) as Element),
            part,
          ).getPropertyValue(name),
        [selector, property, pseudo],
      );
    const fills = () =>
      table.evaluate((root) =>
        [...root.querySelectorAll("tbody > tr")].map(
          (row) => getComputedStyle(row).backgroundColor,
        ),
      );

    await caption(
      browser,
      component,
      "Transparent: before (off). The table is a grey tray, and its body is a white card in it.",
    );
    const tray = await lookOf("", "background-color");
    expect(tray).not.toBe(clear);
    expect(await lookOf("tbody", "background-color")).not.toBe(clear);
    await toggle("Transparent");
    await caption(
      browser,
      component,
      "Transparent: after (on). No tray and no card. The header is a rounded bar.",
    );
    expect(await lookOf("", "background-color")).toBe(clear);
    expect(await lookOf("tbody", "background-color")).toBe(clear);
    expect(await lookOf("th", "background-color")).toBe(tray);
    await toggle("Transparent");

    await caption(
      browser,
      component,
      "Line around, Column lines: before (off). Lines are between the rows only.",
    );
    expect(await lookOf("", "border-top-width")).toBe("0px");
    expect(await lookOf("tbody td + td", "content", "::before")).toBe("none");
    await toggle("Line around");
    await toggle("Column lines");
    await toggle("Green lines");
    await caption(
      browser,
      component,
      "Line around, Column lines, Green lines: after (on). Green lines go around the table, between its rows and between its columns.",
    );
    expect(await lookOf("", "border-top-width")).toBe("1px");
    expect(await lookOf("tbody td + td", "border-inline-start-width", "::before")).toBe("1px");
    await toggle("No row lines");
    await caption(browser, component, "No row lines: after (on). No line is between the rows.");
    expect(await lookOf("tbody tr + tr td", "border-top-width")).toBe("0px");
    for (const name of ["No row lines", "Green lines", "Column lines", "Line around"]) {
      await toggle(name);
    }

    await caption(browser, component, "Stripes: before (off). Every row has the same fill.");
    expect(await fills()).toEqual([clear, clear, clear, clear]);
    await toggle("Stripes");
    await toggle("Yellow stripes");
    await caption(
      browser,
      component,
      "Stripes, Yellow stripes: after (on). The first and the third rows are yellow.",
    );
    expect(await fills()).toEqual([yellow, clear, yellow, clear]);
    await toggle("Second row first");
    await caption(
      browser,
      component,
      "Second row first: after (on). The second and the fourth rows are yellow.",
    );
    expect(await fills()).toEqual([clear, yellow, clear, yellow]);

    await toggle("Fill on hover");
    await toggle("Blue on hover");
    await table.getByRole("cell", { name: "Carrot", exact: true }).hover();
    await caption(
      browser,
      component,
      "Fill on hover: after (on). The row under the pointer, Carrot, is blue.",
    );
    expect(await fills()).toEqual([clear, blue, clear, yellow]);
    for (const name of [
      "Blue on hover",
      "Fill on hover",
      "Second row first",
      "Yellow stripes",
      "Stripes",
    ]) {
      await toggle(name);
    }

    await caption(
      browser,
      component,
      "More space, Caption on top: before (off). The cells have their own space, and the caption is under the table.",
    );
    expect(await lookOf("td", "padding-top")).toBe("12px");
    expect(await lookOf("", "caption-side")).toBe("bottom");
    await toggle("More space");
    await toggle("Caption on top");
    await caption(
      browser,
      component,
      "More space, Caption on top: after (on). 32 px on each side of a text, and the caption is over the table.",
    );
    expect(await lookOf("td", "padding-top")).toBe("32px");
    expect(await lookOf("td", "padding-left")).toBe("32px");
    expect(await lookOf("", "caption-side")).toBe("top");
  });

  test("a header that stays is over the rows that scroll under it, in both looks and with both kinds of scrollbar", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "table", component);
    const section = inSection(playwrightPage(hydrated), "table");
    const scroller = section.getByTestId("table-scroller");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const scrolled = () =>
      scroller.evaluate((root) => {
        const area = root.querySelector("[data-scrollarea-viewport]") ?? root;
        root.scrollIntoView({ block: "center", behavior: "instant" });
        area.scrollTop = 120;
        const heading = root.querySelector("th") as HTMLElement;
        const { left, top } = heading.getBoundingClientRect();
        return {
          from: Math.round(top - area.getBoundingClientRect().top),
          onTop: document.elementFromPoint(left + 24, top + 12) === heading,
        };
      });
    await caption(
      browser,
      component,
      "Header stays: before (off). The header leaves with the rows.",
    );
    expect((await scrolled()).from).toBe(-120);
    await toggle("Header stays");
    await caption(
      browser,
      component,
      "Header stays: after (on). The rows scroll under the header.",
    );
    expect(await scrolled()).toEqual({ from: 0, onTop: true });
    await toggle("Transparent");
    await caption(browser, component, "Header stays, Transparent: the header stays here too.");
    expect(await scrolled()).toEqual({ from: 0, onTop: true });
    await toggle("Browser scrollbars");
    await caption(
      browser,
      component,
      "Browser scrollbars: after (on). The browser's own scrollbar, and the header still stays.",
    );
    expect(await scroller.locator("[data-scrollarea-viewport]").count()).toBe(0);
    expect(await scrolled()).toEqual({ from: 0, onTop: true });
  });

  test("a table from the server takes other data and keeps the rows that stay", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "table", component);
    const section = inSection(playwrightPage(hydrated), "table");
    const table = section.getByTestId("table-data");
    const texts = () =>
      table.evaluate((root) =>
        [...root.querySelectorAll("tr")].map((row) =>
          [...row.children].map((cell) => cell.textContent).join(" | "),
        ),
      );
    await table.evaluate((root) => {
      for (const row of root.querySelectorAll("tbody > tr")) {
        row.setAttribute("data-from-before", "");
      }
    });
    await caption(browser, component, "Second harvest: before (off). Two beds, and 35 kilograms.");
    expect(await texts()).toEqual([
      "Bed | Picked on | Kilograms",
      "North | 2 June | 14",
      "South | 4 June | 21",
      "Both |  | 35",
    ]);
    await section.getByRole("button", { name: "Second harvest", exact: true }).click();
    await caption(browser, component, "Second harvest: after (on). Three beds, and 37 kilograms.");
    await expect
      .poll(texts)
      .toEqual([
        "Bed | Picked on | Kilograms",
        "North | 8 July | 9",
        "South | 9 July | 16",
        "East | 11 July | 12",
        "All three |  | 37",
      ]);
    expect(await table.locator("tbody > tr[data-from-before]").count()).toBe(2);
  });
});
