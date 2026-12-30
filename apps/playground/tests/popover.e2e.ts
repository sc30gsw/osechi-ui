import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";

const test = base.extend(showsOnly("../src/sections/PopoverSection.tsx"));

const name = "Popover";

describe("Popover in a freshly hydrated page", () => {
  test("the target opens and closes its dropdown, Escape and a press outside dismiss it, and each setting changes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "popover");
    const target = section.getByRole("button", { name: "Rename the project", exact: true });
    const dropdown = inSection(page, "popover-portal").getByTestId("popover-rename-dropdown");
    const field = dropdown.getByRole("textbox", { name: "Project name", exact: true });
    const calls = section.getByTestId("popover-rename-calls");
    const toggle = (setting: string) =>
      section.getByRole("button", { name: setting, exact: true }).click();
    const boxes = async () => {
      const [on, panel] = await Promise.all([target.boundingBox(), dropdown.boundingBox()]);
      if (on === null || panel === null) throw new Error("The target or the dropdown has no box.");
      return { on, panel };
    };
    const targetTakesPresses = () =>
      target.evaluate((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
      });
    const opens = async () => {
      await target.click();
      await dropdown.waitFor();
      await field.waitFor();
    };
    const closes = () => dropdown.waitFor({ state: "hidden" });

    await caption(browser, name, "Before: closed. The target says it opens a dialog.");
    expect(await dropdown.count()).toBe(0);
    expect(await target.getAttribute("aria-haspopup")).toBe("dialog");
    expect(await target.getAttribute("aria-expanded")).toBe("false");

    await opens();
    await expect
      .poll(() => field.evaluate((element) => element === document.activeElement))
      .toBe(true);
    await caption(
      browser,
      name,
      "After a press: the dropdown is under the target, focus is in its field.",
    );
    expect(await target.getAttribute("aria-expanded")).toBe("true");
    const under = await boxes();
    expect(under.panel.y).toBeGreaterThan(under.on.y + under.on.height);
    expect(Math.abs(under.panel.x - under.on.x)).toBeLessThan(1.5);

    await field.press("Escape");
    await closes();
    await caption(browser, name, "After Escape: closed, and focus is back on the target.");
    expect(await target.evaluate((element) => element === document.activeElement)).toBe(true);
    expect(await calls.textContent()).toBe("open dismiss close");

    await opens();
    await section.getByRole("heading", { name, exact: true }).click();
    await closes();
    await caption(browser, name, "After a press outside: closed again.");
    expect(await calls.textContent()).toBe("open dismiss close open dismiss close");

    await toggle("To the right");
    await toggle("With arrow");
    await opens();
    await caption(
      browser,
      name,
      "To the right, With arrow: after (on). The arrow points at the target.",
    );
    const beside = await boxes();
    expect(beside.panel.x).toBeGreaterThan(beside.on.x + beside.on.width);
    expect(await dropdown.locator(".osechi-Popover-arrow").count()).toBe(1);
    await target.click();
    await closes();

    await toggle("With overlay");
    await opens();
    await expect.poll(targetTakesPresses).toBe(false);
    await caption(browser, name, "With overlay: after (on). The page behind is dimmed.");
    await field.press("Escape");
    await closes();
    await expect.poll(targetTakesPresses).toBe(true);

    await toggle("With overlay");
    await toggle("Keep mounted");
    await opens();
    await field.fill("Osechi");
    await field.press("Escape");
    await closes();
    await caption(browser, name, "Keep mounted: after (on). The closed dropdown keeps its text.");
    expect(await dropdown.locator("input").inputValue()).toBe("Osechi");
  });

  test("a function child has the target's ARIA attributes in the server's HTML, and the app holds the state", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const html = await (await page.request.get(page.url())).text();
    expect(html).toMatch(/<button(?=[^>]*aria-haspopup="dialog")[^>]*aria-expanded="false"[^>]*>/);

    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const card = inSection(page, "popover").getByTestId("popover-confirm");
    const dropdown = card.getByTestId("popover-confirm-dropdown");
    await caption(browser, name, "Before: the app holds opened, and it is false.");
    await card.getByRole("button", { name: "Delete the project", exact: true }).click();
    await dropdown.waitFor();
    await caption(browser, name, "After: the app opened the dropdown, over the target.");
    expect(await dropdown.getAttribute("data-position")).toBe("top");
    expect(await dropdown.locator(".osechi-Popover-arrow").count()).toBe(1);
    await card.getByRole("button", { name: "Keep it", exact: true }).click();
    await dropdown.waitFor({ state: "hidden" });
  });

  test("a wrapper around a field, hydrated from the server's HTML, opens its dropdown and gets no role and no tab stop", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const section = inSection(playwrightPage(hydrated), "popover");
    for (const kind of ["element", "function"]) {
      const wrapper = section.getByTestId(`popover-search-${kind}`);
      await wrapper.locator("input").click();
      await expect.poll(() => wrapper.getAttribute("aria-expanded")).toBe("true");
      expect(await wrapper.getAttribute("role"), kind).toBe(null);
      expect(await wrapper.getAttribute("tabindex"), kind).toBe(null);
      await wrapper.locator("input").pressSequentially("a b");
      expect(await wrapper.locator("input").inputValue(), kind).toBe("a b");
    }
  });

  test("looks, and answers to a press or a key, change the Popover that has them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "popover").getByTestId("popover-filter");
    const target = card.getByRole("button", { name: "Filter the files", exact: true });
    const dropdown = card.getByTestId("popover-filter-dropdown");
    const field = dropdown.getByRole("textbox", { name: "Owner", exact: true });
    const flip = (setting: string) =>
      card.getByRole("button", { name: setting, exact: true }).click();
    const opens = async () => {
      await target.click();
      await dropdown.waitFor();
      await settled(page);
    };
    const closes = async () => {
      await target.click();
      await dropdown.waitFor({ state: "hidden" });
    };
    const isAwayBy = async () => {
      const [on, panel] = await Promise.all([target.boundingBox(), dropdown.boundingBox()]);
      if (on === null || panel === null) throw new Error("The target or the dropdown has no box.");
      return {
        down: Math.round(panel.y - on.y - on.height),
        across: Math.round(panel.x + panel.width / 2 - on.x - on.width / 2),
      };
    };
    const styleOf = (property: string) =>
      dropdown.evaluate(
        (element, key) => getComputedStyle(element).getPropertyValue(key),
        property,
      );
    const arrowWidth = () =>
      dropdown
        .locator(".osechi-Popover-arrow")
        .evaluate((element) => (element instanceof HTMLElement ? element.offsetWidth : 0));

    await target.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await opens();
    await caption(browser, name, "Before: 8 pixels under the target, with a middle shadow.");
    const near = await isAwayBy();
    const shadow = await styleOf("box-shadow");
    expect(near.down).toBe(8);
    expect(await styleOf("z-index")).toBe("400");
    expect(await card.getByTestId("popover-filter-side").textContent()).toBe("bottom");
    await closes();

    await flip("Moved both ways");
    await flip("Large shadow");
    await opens();
    await caption(browser, name, "Moved both ways, Large shadow: after (on).");
    const moved = await isAwayBy();
    expect(moved.down).toBe(24);
    expect(moved.across - near.across).toBe(40);
    expect(await styleOf("box-shadow")).not.toBe(shadow);
    await closes();
    await flip("Moved both ways");
    await flip("Large shadow");

    const sideAtThePageEnd = async () => {
      await target.evaluate((element) => element.scrollIntoView({ block: "end" }));
      await opens();
      const side = await dropdown.getAttribute("data-position");
      expect(await card.getByTestId("popover-filter-side").textContent()).toBe(side);
      return side;
    };
    expect(await sideAtThePageEnd()).toBe("top");
    await caption(browser, name, "At the end of the page: before. It goes above the target.");
    await closes();
    await flip("Kept on its side");
    expect(await sideAtThePageEnd()).toBe("bottom");
    await caption(browser, name, "Kept on its side: after (on). It stays under the target.");
    await closes();
    await flip("Kept on its side");
    await target.evaluate((element) => element.scrollIntoView({ block: "center" }));

    await flip("Large round arrow");
    await opens();
    await caption(browser, name, "Large round arrow: after (on).");
    expect(await arrowWidth()).toBe(20);
    await closes();
    await flip("Large round arrow");

    await flip("Arrow near the corner");
    await opens();
    await caption(browser, name, "Arrow near the corner: after (on). 40 pixels from the start.");
    expect(
      await dropdown
        .locator(".osechi-Popover-arrow")
        .evaluate((element) => (element instanceof HTMLElement ? element.offsetLeft : 0)),
    ).toBe(40);
    await closes();
    await flip("Arrow near the corner");

    await flip("Arrow on the corner");
    await opens();
    await caption(browser, name, "Arrow on the corner: after (on). It is part of the corner.");
    expect(await styleOf("border-top-left-radius")).toBe("0px");
    await closes();
    await flip("Arrow on the corner");

    await flip("Closed by display");
    await expect.poll(() => dropdown.count()).toBe(1);
    expect(await dropdown.evaluate((element) => element.style.display)).toBe("none");
    await flip("Closed by display");

    await flip("Stays on a press outside");
    await flip("Stays on Escape");
    await opens();
    await field.press("Escape");
    const beside = await target.boundingBox();
    if (beside === null) throw new Error("The target has no box.");
    await page.mouse.click(8, beside.y + beside.height / 2);
    await settled(page);
    await caption(
      browser,
      name,
      "Stays on Escape, Stays on a press outside: after (on). Both leave it open.",
    );
    expect(await dropdown.isVisible()).toBe(true);
    await closes();
    await flip("Stays on a press outside");
    await flip("Stays on Escape");

    await flip("Without roles");
    await opens();
    await caption(browser, name, "Without roles: after (on). The dropdown is no dialog.");
    expect(await dropdown.getAttribute("role")).toBe(null);
    await closes();
    await flip("Without roles");

    await flip("Never opens");
    await target.click();
    await settled(page);
    await caption(browser, name, "Never opens: after (on). A press on the target does nothing.");
    expect(await dropdown.count()).toBe(0);
  });

  test("a word that wraps has its dropdown beside one of its lines only while the app asks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "popover").getByTestId("popover-word");
    const word = card.locator("mark");
    const dropdown = card.getByTestId("popover-word-dropdown");
    const isAboveItsFirstLine = async () => {
      const middle = await dropdown.evaluate((element) => {
        const { left, width } = element.getBoundingClientRect();
        return left + width / 2;
      });
      return word.evaluate((element, at) => {
        const line = element.getClientRects()[0];
        if (line === undefined) throw new Error("The word has no line.");
        return Math.abs(line.left + line.width / 2 - at) < 2;
      }, middle);
    };
    const shows = async () => {
      await word.click();
      await dropdown.waitFor();
      await settled(page);
    };

    await shows();
    await caption(browser, name, "Before: above the middle of all lines of the word.");
    expect(await isAboveItsFirstLine()).toBe(false);
    await word.click();
    await dropdown.waitFor({ state: "hidden" });

    await card.getByRole("button", { name: "Beside one line", exact: true }).click();
    await shows();
    await caption(browser, name, "Beside one line: after (on). Above the first line.");
    expect(await isAboveItsFirstLine()).toBe(true);
  });

  test("a Popover that starts open closes by a press on its target, which has the class it is given", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "popover").getByTestId("popover-tip");
    const dropdown = card.getByTestId("popover-tip-dropdown");
    await caption(browser, name, "Before: the new feature is not on the page.");
    await card.getByRole("button", { name: "Show the new feature", exact: true }).click();
    await dropdown.waitFor();
    await settled(page);
    await caption(browser, name, "After: its Popover came with it, open.");
    const share = card.getByRole("button", { name: "Share", exact: true });
    expect(await share.getAttribute("aria-expanded")).toBe("true");
    expect(await share.evaluate((node) => node.classList.contains("outlined"))).toBe(true);
    await share.click();
    await dropdown.waitFor({ state: "hidden" });
  });

  test("in a Popover.Group the Popover that opens closes the one that was open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const toolbar = inSection(page, "popover").getByTestId("popover-toolbar");
    const target = (format: string) => toolbar.getByRole("button", { name: format, exact: true });
    const dropdown = (format: string) => toolbar.getByRole("dialog", { name: format, exact: true });
    await caption(browser, name, "Before: three Popovers share one group, and none is open.");
    expect(await toolbar.getByRole("dialog").count()).toBe(0);
    await target("Font").click();
    await dropdown("Font").waitFor();
    await caption(browser, name, "The first one opens. A press outside does not close it.");
    for (const [before, next] of [
      ["Font", "Spacing"],
      ["Spacing", "Colour"],
    ]) {
      await target(next).click();
      await dropdown(next).waitFor();
      await dropdown(before).waitFor({ state: "hidden" });
      expect(await target(before).getAttribute("aria-expanded")).toBe("false");
      expect(await target(next).evaluate((node) => node === document.activeElement)).toBe(true);
    }
    await caption(browser, name, "After: the next one opened, and the group closed the other.");
  });

  test("a long list scrolls inside its dropdown, with the scrollbar at the edge and the padding kept", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "popover").getByTestId("popover-cities");
    const dropdown = card.getByTestId("popover-cities-dropdown");
    const list = card.getByRole("region", { name: "Cities", exact: true });
    const last = list.getByText("City 30", { exact: true });
    const edges = async (item: Locator) => {
      const [panel, box] = await Promise.all([dropdown.boundingBox(), item.boundingBox()]);
      if (panel === null || box === null) throw new Error("The dropdown or the item has no box.");
      return Math.round(panel.x + panel.width - box.x - box.width);
    };
    await caption(browser, name, "Before: the dropdown with 30 cities is closed.");
    await card.getByRole("button", { name: "Show the cities", exact: true }).click();
    await dropdown.waitFor();
    await settled(page);
    await caption(browser, name, "After a press: the list is as tall as it may grow.");
    expect(await list.evaluate((element) => element.clientHeight)).toBe(180);
    expect(await edges(last)).toBe(16);

    await list.press("End");
    await expect
      .poll(() =>
        list.evaluate(
          (element) => element.scrollHeight - element.clientHeight - Math.round(element.scrollTop),
        ),
      )
      .toBe(0);
    const scrollbar = card.locator('.osechi-ScrollArea-scrollbar[data-orientation="vertical"]');
    expect(await edges(scrollbar)).toBe(0);
    await caption(
      browser,
      name,
      "After End: the last city. The scrollbar is at the edge of the dropdown.",
    );
  });
});
