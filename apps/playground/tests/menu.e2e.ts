import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { pressKey } from "#/tests/support/press-key.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/MenuSection.tsx"));

const name = "Menu";

describe("Menu in a freshly hydrated page", () => {
  test("a press opens it, the keys and letters move through its items, and an item picks and closes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menu").getByTestId("menu-file");
    const target = card.getByRole("button", { name: "Edit the file", exact: true });
    const dropdown = inSection(page, "menu-portal").getByTestId("menu-file-dropdown");
    const picked = () => card.getByTestId("menu-file-picked").textContent();
    const focused = () => page.evaluate(() => document.activeElement?.textContent ?? "");
    const opens = async () => {
      await target.click();
      await dropdown.waitFor();
      await expect
        .poll(() => dropdown.evaluate((element) => element === document.activeElement))
        .toBe(true);
      await settled(page);
    };
    const closes = () => dropdown.waitFor({ state: "hidden" });
    const flip = (setting: string) =>
      card.getByRole("button", { name: setting, exact: true }).click();

    await caption(browser, name, "Before: closed. The target says it opens a menu.");
    expect(await target.getAttribute("aria-haspopup")).toBe("menu");
    expect(await dropdown.count()).toBe(0);

    await opens();
    await caption(browser, name, "After a press: open, under the target.");
    await pressKey(page, "ArrowDown");
    expect(await focused()).toContain("Rename");
    await pressKey(page, "ArrowDown");
    await caption(browser, name, "Two arrows down: the disabled item is passed over.");
    expect(await focused()).toContain("Duplicate");
    await pressKey(page, "End");
    await pressKey(page, "ArrowDown");
    expect(await focused()).toContain("Rename");
    await page.keyboard.type("de");
    await caption(browser, name, "Typing d, e: focus goes to Delete.");
    expect(await focused()).toBe("Delete");
    await pressKey(page, "Enter");
    await closes();
    await caption(browser, name, "Enter: picked, closed, and focus is back on the target.");
    expect(await picked()).toBe("Delete");
    expect(await target.evaluate((element) => element === document.activeElement)).toBe(true);
    expect(await card.getByTestId("menu-file-calls").textContent()).toBe("open close");

    await flip("Ends stop");
    await opens();
    await pressKey(page, "End");
    await pressKey(page, "ArrowDown");
    await caption(browser, name, "Ends stop: after (on). The last item keeps the focus.");
    expect(await focused()).toBe("Delete");
    await pressKey(page, "Escape");
    await closes();

    await flip("Stays open on a press");
    await flip("Filled");
    await opens();
    await dropdown.getByRole("menuitem", { name: /Duplicate/ }).click();
    await settled(page);
    await caption(browser, name, "Stays open on a press, Filled: after (on).");
    expect(await picked()).toBe("Duplicate");
    expect(await dropdown.isVisible()).toBe(true);
    await target.click();
    await closes();
  });

  test("the pointer opens it, may cross to its items, and a press keeps it open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "menu");
    const byHover = section.getByTestId("menu-hover-dropdown");
    await section.getByRole("button", { name: "Open on hover", exact: true }).hover();
    await byHover.waitFor();
    await byHover.getByRole("menuitem", { name: "Week", exact: true }).hover();
    await caption(browser, name, "Hover: open, and it stays while the pointer is on an item.");
    expect(await byHover.isVisible()).toBe(true);
    await section.getByRole("heading", { name, exact: true }).hover();
    await byHover.waitFor({ state: "hidden" });

    const either = section.getByRole("button", { name: "Open on hover or press", exact: true });
    const kept = section.getByTestId("menu-click-hover-dropdown");
    await either.click();
    await kept.waitFor();
    await section.getByRole("heading", { name, exact: true }).hover();
    await caption(browser, name, "Pressed: it stays once the pointer has left.");
    expect(await kept.isVisible()).toBe(true);
    await section.getByRole("heading", { name, exact: true }).click();
    await kept.waitFor({ state: "hidden" });
  });

  test("the server's HTML names the target's menu, and the app holds whether it is open", async ({
    browser,
    hydrated,
  }) => {
    const page = playwrightPage(hydrated);
    const html = await (await page.request.get(page.url())).text();
    expect(html).toMatch(/<button(?=[^>]*aria-haspopup="menu")[^>]*aria-expanded="false"[^>]*>/);

    await focusOn(browser, "menu", name);
    const card = inSection(page, "menu").getByTestId("menu-account");
    const dropdown = card.getByTestId("menu-account-dropdown");
    await card.getByRole("button", { name: "Hana Sato", exact: true }).click();
    await dropdown.waitFor();
    await dropdown.getByRole("menuitem", { name: "Turn sound off", exact: true }).click();
    await dropdown.getByRole("menuitem", { name: "Turn sound on", exact: true }).waitFor();
    await caption(browser, name, "An item with closeMenuOnClick false leaves it open.");
    expect(await card.getByTestId("menu-account-state").textContent()).toBe("open");
    await dropdown.getByRole("menuitem", { name: "Sign out", exact: true }).click();
    await dropdown.waitFor({ state: "hidden" });
    expect(await card.getByTestId("menu-account-state").textContent()).toBe("closed");
  });

  test("checkbox and radio items change on a press and leave the menu open", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menu").getByTestId("menu-view");
    const dropdown = card.getByTestId("menu-view-dropdown");
    const state = () => card.getByTestId("menu-view-state").textContent();
    const row = (label: string) => dropdown.locator("[data-menu-item]", { hasText: label });

    await card.getByRole("button", { name: "Change the view", exact: true }).click();
    await dropdown.waitFor();
    await settled(page);
    await caption(
      browser,
      name,
      "Open: the grid is ticked, Small has the dot, and labels line up.",
    );
    expect(await row("Show the grid").getAttribute("aria-checked")).toBe("true");
    expect(await state()).toBe("grid small not wrapped");

    await row("Show the rulers").click();
    await row("Show the grid").click();
    await caption(browser, name, "Rulers ticked, grid not: the menu stays open.");
    expect(await state()).toBe("rulers small not wrapped");

    await row("Large").click();
    await caption(browser, name, "Large has the dot, and Small lost it.");
    expect(await row("Small").getAttribute("aria-checked")).toBe("false");
    expect(await state()).toBe("rulers large not wrapped");

    await pressKey(page, "Home");
    await pressKey(page, "ArrowDown");
    await pressKey(page, "Space");
    await caption(browser, name, "By the keyboard: Space ticks Wrap the lines.");
    expect(await state()).toBe("rulers large wrapped");
    expect(await dropdown.isVisible()).toBe(true);
  });

  test("a menu keeps what its items check, and an item with closeMenuOnClick closes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "menu", name);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "menu").getByTestId("menu-sort");
    const dropdown = card.getByTestId("menu-sort-dropdown");
    const row = (label: string) => dropdown.locator("[data-menu-item]", { hasText: label });
    const isChecked = (label: string) => row(label).getAttribute("aria-checked");
    const opens = async () => {
      await card.getByRole("button", { name: "Sort the list", exact: true }).click();
      await dropdown.waitFor();
      await settled(page);
    };

    await opens();
    await caption(browser, name, "Open: dots for the menu, and a tick of its own for Size.");
    await row("Oldest first").click();
    await row("Deleted files").click();
    await caption(browser, name, "Oldest first is checked, and Deleted files is not.");
    expect(await isChecked("Newest first")).toBe("false");
    expect(await isChecked("Deleted files")).toBe("false");
    expect(await card.getByTestId("menu-sort-state").textContent()).toBe("oldest");

    await row("My files").click();
    await dropdown.waitFor({ state: "hidden" });
    await opens();
    await caption(browser, name, "It closed, and opens again with My files checked.");
    expect(await isChecked("My files")).toBe("true");
    expect(await isChecked("Every file")).toBe("false");
  });
});
