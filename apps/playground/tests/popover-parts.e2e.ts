import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PopoverSection.tsx"));

describe("the parts of Popover in a freshly hydrated page", () => {
  test("in a Popover.Group the Popover that opens closes the one that was open", async ({
    browser,
    hydrated,
  }) => {
    const name = "Popover.Group";
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const toolbar = inSection(page, "popover").getByTestId("popover-toolbar");
    await toolbar.evaluate((element) => element.scrollIntoView({ block: "center" }));
    const target = (format: string) => toolbar.getByRole("button", { name: format, exact: true });
    const dropdown = (format: string) => toolbar.getByRole("dialog", { name: format, exact: true });
    const one = (...parts: Locator[]) => ({ image: "single-open", parts });
    const opens = async (format: string) => {
      await target(format).click();
      await dropdown(format).waitFor();
      await settled(page);
    };
    expect(await toolbar.getByRole("dialog").count()).toBe(0);
    await opens("Font");
    await caption(
      browser,
      name,
      "Spacing を押す前：Font の Popover が開いている。",
      one(dropdown("Font"), target("Spacing")),
    );
    await opens("Spacing");
    await dropdown("Font").waitFor({ state: "hidden" });
    await caption(
      browser,
      name,
      "Spacing を押した後：Font の Popover が閉じ、Spacing の Popover だけが開いている。",
      one(target("Font"), dropdown("Spacing")),
    );
    for (const [before, next] of [
      ["Spacing", "Colour"],
      ["Colour", "Font"],
    ]) {
      await opens(next);
      await dropdown(before).waitFor({ state: "hidden" });
      expect(await target(before).getAttribute("aria-expanded")).toBe("false");
      expect(await target(next).evaluate((node) => node === document.activeElement)).toBe(true);
    }
  });

  test("a long list scrolls inside its dropdown, with the scrollbar at the edge and the padding kept", async ({
    browser,
    hydrated,
  }) => {
    const name = "Popover.ScrollArea";
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"], "bottom");
    const page = playwrightPage(hydrated);
    const card = inSection(page, "popover").getByTestId("popover-cities");
    const dropdown = card.getByTestId("popover-cities-dropdown");
    const list = card.getByRole("region", { name: "Cities", exact: true });
    const city = (number: number) => list.getByText(`City ${number}`, { exact: true });
    const scrollbar = card.locator('.osechi-ScrollArea-scrollbar[data-orientation="vertical"]');
    const edges = async (item: Locator) => {
      const [panel, box] = await Promise.all([dropdown.boundingBox(), item.boundingBox()]);
      if (panel === null || box === null) throw new Error("The dropdown or the item has no box.");
      return Math.round(panel.x + panel.width - box.x - box.width);
    };
    const target = card.getByRole("button", { name: "Show the cities", exact: true });
    await target.evaluate((element) => element.scrollIntoView({ block: "start" }));
    await caption(browser, name, "押す前：30 の都市を持つ Popover は閉じている。", {
      image: "long-list",
      parts: [target],
    });
    await target.click();
    await dropdown.waitFor();
    await settled(page);
    await caption(
      browser,
      name,
      "開いた後：リストは決めた高さの 180px で止まり、City 1 から並んでいる。",
      { image: "long-list", parts: [list, city(1)] },
    );
    expect(await list.evaluate((element) => element.clientHeight)).toBe(180);
    expect(await edges(city(1))).toBe(16);

    await list.press("End");
    await expect
      .poll(() =>
        list.evaluate(
          (element) => element.scrollHeight - element.clientHeight - Math.round(element.scrollTop),
        ),
      )
      .toBe(0);
    expect(await edges(scrollbar)).toBe(0);
    await caption(
      browser,
      name,
      "End キーの後：中だけが動き、最後の City 30 が見える。スクロールバーは Popover の端にある。",
      { image: "long-list", parts: [scrollbar, city(30)] },
    );
  });
});
