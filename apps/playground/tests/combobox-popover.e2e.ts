import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  comboboxPopoverNames,
  comboboxPopoverPortals,
  comboboxPopoverSectionId,
  type comboboxPopoverToggles,
  issueLabels,
  rooms,
  roomsButtonId,
} from "#/src/sections/combobox-popover-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ComboboxPopoverSection.tsx"));

const component = "ComboboxPopover";
const portals = Object.values(comboboxPopoverPortals).map((id) => `#${id}`);

describe("the combobox popovers of the playground", () => {
  test("a button opens a list of labels that stays open while several are chosen, and its search narrows it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, comboboxPopoverSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, comboboxPopoverSectionId);
    const target = section.getByRole("combobox", {
      name: comboboxPopoverNames.labels,
      exact: true,
    });
    const list = inSection(page, comboboxPopoverPortals.labels);
    const names = () => list.getByRole("option").allTextContents();
    const chosen = () => list.getByRole("option", { selected: true }).allTextContents();
    const asked = section.getByRole("status", { name: "Labels asked for", exact: true });
    const search = list.getByPlaceholder("Find a label", { exact: true });
    const sent = () =>
      section
        .locator("form:has([role=combobox])")
        .evaluate((form) => new FormData(form as HTMLFormElement).get("labels"));
    const press = (name: (typeof comboboxPopoverToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    const [bug, feature, first, question] = issueLabels as [string, string, string, string];
    const take = (name: string) => list.getByRole("option", { name, exact: true }).click();

    await caption(
      browser,
      component,
      "Labels: before. The issue has one label, and no list shows.",
    );
    expect(await sent()).toBe(bug);
    await target.click();
    await expect.poll(names).toEqual(issueLabels);
    await expect.poll(() => search.evaluate((it) => it === document.activeElement)).toBe(true);
    await caption(browser, component, "The button opened the list, and the search has the focus.");
    await take(question);
    await take(feature);
    await expect.poll(chosen).toEqual([bug, feature, question]);
    await expect.poll(sent).toBe([bug, question, feature].join(","));
    await caption(browser, component, "Labels: after. Three are chosen and the list stays open.");

    await search.fill("first");
    await expect.poll(names).toEqual([first]);
    await caption(browser, component, "Search: only the label with this text shows.");
    await search.fill("none");
    await expect
      .poll(() => list.getByText("No label has this name", { exact: true }).isVisible())
      .toBe(true);
    await caption(browser, component, "Search: with no such label a message shows.");
    await page.keyboard.press("Escape");
    await expect.poll(() => target.getAttribute("aria-expanded")).toBe("false");
    await expect.poll(() => target.evaluate((it) => it === document.activeElement)).toBe(true);
    await caption(browser, component, "Escape closed the list, and the button has the focus.");

    await press("Refuse the labels");
    await press("Drop the search");
    await target.click();
    await take(first);
    await expect.poll(() => asked.textContent()).toBe([bug, question, feature, first].join(", "));
    await expect.poll(chosen).toEqual([bug, feature, question]);
    await caption(browser, component, "Refuse: after (on). The app was asked and took nothing.");
    await page.keyboard.press("Escape");

    const tick = () =>
      list
        .getByRole("option", { name: bug, exact: true })
        .evaluate((option) => option.lastElementChild?.tagName.toLowerCase());
    await target.click();
    await expect.poll(tick).not.toBe("svg");
    await caption(browser, component, "Tick: before (left).");
    await page.keyboard.press("Escape");
    await press("Tick the labels at the end");
    await press("Line the labels up");
    await target.click();
    await expect.poll(tick).toBe("svg");
    await caption(browser, component, "Tick: after (right), with room for it on every label.");
  });

  test("the keys change the plan, choosing it again leaves none, and a setting keeps one chosen", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, comboboxPopoverSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, comboboxPopoverSectionId);
    const target = section.getByRole("combobox", { name: comboboxPopoverNames.plan, exact: true });
    const list = inSection(page, comboboxPopoverPortals.plan);
    const marked = () => list.locator("[data-combobox-selected]").allTextContents();
    const sent = () =>
      section
        .locator("form:has([role=combobox])")
        .evaluate((form) => new FormData(form as HTMLFormElement).get("plan"));
    const press = (name: (typeof comboboxPopoverToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();

    await caption(browser, component, "Plan: before. The form sends 12, the Team plan.");
    expect(await sent()).toBe("12");
    await target.focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(marked).toEqual(["Team"]);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(sent).toBe("40");
    await caption(browser, component, "Plan: after. The arrow keys and Enter took Company.");

    await target.click();
    await list.getByRole("option", { name: "Company", exact: true }).click();
    await expect.poll(sent).toBe("");
    await caption(browser, component, "Choosing Company again left no plan.");

    await press("Keep a plan chosen");
    await press("Mark the first plan");
    await press("Write the plans with a price");
    await target.click();
    await expect.poll(marked).toEqual(["Free, $0"]);
    await caption(browser, component, "First plan: after (on). It is marked, with its price.");
    await page.keyboard.press("Enter");
    await expect.poll(sent).toBe("0");
    await target.click();
    await list.getByRole("option", { name: "Free, $0", exact: true }).click();
    await expect.poll(() => target.getAttribute("aria-expanded")).toBe("false");
    expect(await sent()).toBe("0");
    await caption(browser, component, "Keep: after (on). Choosing Free again keeps it.");
  });

  test("the app holds a list open and its search text, limits what it shows, and another form sends the rooms", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, comboboxPopoverSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, comboboxPopoverSectionId);
    const target = section.getByRole("combobox", { name: comboboxPopoverNames.rooms, exact: true });
    const list = inSection(page, comboboxPopoverPortals.rooms);
    const names = () => list.getByRole("option").allTextContents();
    const ticks = () => list.locator("[role=option] svg").count();
    const sent = section.getByTitle("The rooms that are sent", { exact: true });

    await caption(browser, component, "Rooms: before. The app gave the search the text Room 2.");
    await target.click();
    expect(await target.getAttribute("id")).toBe(roomsButtonId);
    await expect.poll(names).toEqual(rooms.filter((room) => room.startsWith("Room 2")).slice(0, 8));
    await caption(browser, component, "Rooms: its own filter shows 8 of the 11 at most.");
    expect(await ticks()).toBe(0);
    await list.getByRole("option", { name: "Room 20", exact: true }).click();
    await expect
      .poll(() => section.getByRole("status", { name: "Room pressed", exact: true }).textContent())
      .toBe("Room 20");
    await expect.poll(() => sent.inputValue()).toBe("Room 2 and Room 21 and Room 20");
    expect(await sent.evaluate((input) => (input as HTMLInputElement).form?.id ?? "none")).not.toBe(
      "none",
    );
    await expect.poll(names).toEqual(rooms.slice(0, 8));
    await caption(browser, component, "Rooms: after. Room 20 is added and the search is empty.");
    await page.keyboard.press("Escape");
    await expect.poll(() => target.getAttribute("aria-expanded")).toBe("false");

    const press = (name: (typeof comboboxPopoverToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    await press("Tick the rooms");
    await press("Let the rooms scroll with the list");
    await target.click();
    await expect.poll(ticks).toBe(1);
    await expect.poll(() => list.locator("[data-scrollarea-viewport]").count()).toBe(0);
    await caption(browser, component, "Ticks and no scroll area: after (on).");

    await page.keyboard.press("Escape");
    await section
      .getByRole("combobox", { name: comboboxPopoverNames.reviewer, exact: true })
      .click();
    const reviewers = inSection(page, comboboxPopoverPortals.reviewer).getByRole("option");
    await expect.poll(() => reviewers.allTextContents()).toEqual(["Haru"]);
    await caption(browser, component, "Reviewer: the search starts with the text ha.");
  });
});
