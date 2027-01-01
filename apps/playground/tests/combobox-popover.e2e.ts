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
import { still, toTheMiddle } from "#/tests/support/still.ts";

const test = base.extend(showsOnly("../src/sections/ComboboxPopoverSection.tsx"));

const component = "ComboboxPopover";
const portals = Object.values(comboboxPopoverPortals).map((id) => `#${id}`);

const labels = {
  before: "操作の前: ラベルは Bug だけで、一覧は閉じています。",
  after: "2 つ選んだ後: 3 つにチェックが付き、一覧は開いたままです。",
} as const;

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
    await toTheMiddle(target);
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

    await caption(browser, component, labels.before, still("chooses-labels", target));
    expect(await sent()).toBe(bug);
    await target.click();
    await expect.poll(names).toEqual(issueLabels);
    await expect.poll(() => search.evaluate((it) => it === document.activeElement)).toBe(true);
    await caption(
      browser,
      component,
      "ボタンを押すと一覧が開き、検索欄にフォーカスが入ります。",
      still("narrows-the-labels", search, list.getByRole("listbox")),
    );
    await take(question);
    await take(feature);
    await expect.poll(chosen).toEqual([bug, feature, question]);
    await expect.poll(sent).toBe([bug, question, feature].join(","));
    await caption(
      browser,
      component,
      labels.after,
      still("chooses-labels", target, list.getByRole("listbox")),
    );

    await search.fill("first");
    await expect.poll(names).toEqual([first]);
    await caption(
      browser,
      component,
      "検索: first と打つと、その文字を含むラベルだけが残ります。",
      still("narrows-the-labels", search, list.getByRole("listbox")),
    );
    await search.fill("none");
    await expect
      .poll(() => list.getByText("No label has this name", { exact: true }).isVisible())
      .toBe(true);
    await caption(browser, component, "検索: 合うラベルがないと、メッセージが出ます。");
    await page.keyboard.press("Escape");
    await expect.poll(() => target.getAttribute("aria-expanded")).toBe("false");
    await expect.poll(() => target.evaluate((it) => it === document.activeElement)).toBe(true);
    await caption(
      browser,
      component,
      "Escape で一覧が閉じ、フォーカスがボタンに戻ります。",
      still("the-app-refuses", target, asked),
    );

    await press("Refuse the labels");
    await press("Drop the search");
    await target.click();
    await take(first);
    await expect.poll(() => asked.textContent()).toBe([bug, question, feature, first].join(", "));
    await expect.poll(chosen).toEqual([bug, feature, question]);
    await page.keyboard.press("Escape");
    await expect.poll(() => target.getAttribute("aria-expanded")).toBe("false");
    await caption(
      browser,
      component,
      "断る設定をオン: アプリに届きますが、選択は変わりません。",
      still("the-app-refuses", target, asked),
    );

    const tick = () =>
      list
        .getByRole("option", { name: bug, exact: true })
        .evaluate((option) => option.lastElementChild?.tagName.toLowerCase());
    await target.click();
    await expect.poll(tick).not.toBe("svg");
    await caption(
      browser,
      component,
      "チェックの位置を変える前: 名前の左にあります。",
      still("moves-the-ticks", list.getByRole("listbox")),
    );
    await page.keyboard.press("Escape");
    await press("Tick the labels at the end");
    await press("Line the labels up");
    await target.click();
    await expect.poll(tick).toBe("svg");
    await caption(
      browser,
      component,
      "チェックの位置を変えた後: 名前の右にあります。",
      still("moves-the-ticks", list.getByRole("listbox")),
    );
  });

  test("the keys change the plan, choosing it again leaves none, and a setting keeps one chosen", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, comboboxPopoverSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, comboboxPopoverSectionId);
    const target = section.getByRole("combobox", { name: comboboxPopoverNames.plan, exact: true });
    await toTheMiddle(target);
    const list = inSection(page, comboboxPopoverPortals.plan);
    const marked = () => list.locator("[data-combobox-selected]").allTextContents();
    const sent = () =>
      section
        .locator("form:has([role=combobox])")
        .evaluate((form) => new FormData(form as HTMLFormElement).get("plan"));
    const press = (name: (typeof comboboxPopoverToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();

    expect(await sent()).toBe("12");
    await target.focus();
    await page.keyboard.press("ArrowDown");
    await expect.poll(marked).toEqual(["Team"]);
    await caption(
      browser,
      component,
      "下矢印キーで開いた所: Team にチェックがあり、フォームは 12 を送ります。",
      still("changes-by-the-keys", list.getByRole("listbox")),
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(sent).toBe("40");
    await target.click();
    await caption(
      browser,
      component,
      "下矢印キーと Enter の後: チェックが Company に移りました。",
      still("changes-by-the-keys", list.getByRole("listbox")),
    );

    await list.getByRole("option", { name: "Company", exact: true }).click();
    await expect.poll(sent).toBe("");
    await caption(
      browser,
      component,
      "Company をもう一度選ぶと、何も選ばれていない状態になります。",
    );

    await press("Keep a plan chosen");
    await press("Mark the first plan");
    await press("Write the plans with a price");
    await target.click();
    await expect.poll(marked).toEqual(["Free, $0"]);
    await caption(
      browser,
      component,
      "先頭に印を付ける設定をオン: 開くと先頭の Free に印が付きます。",
    );
    await page.keyboard.press("Enter");
    await expect.poll(sent).toBe("0");
    await target.click();
    await list.getByRole("option", { name: "Free, $0", exact: true }).click();
    await expect.poll(() => target.getAttribute("aria-expanded")).toBe("false");
    expect(await sent()).toBe("0");
    await caption(browser, component, "外せない設定をオン: Free をもう一度選んでも残ります。");
  });

  test("the app holds a list open and its search text, limits what it shows, and another form sends the rooms", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, comboboxPopoverSectionId, component, portals);
    const page = playwrightPage(hydrated);
    const section = inSection(page, comboboxPopoverSectionId);
    const target = section.getByRole("combobox", { name: comboboxPopoverNames.rooms, exact: true });
    await toTheMiddle(target);
    const list = inSection(page, comboboxPopoverPortals.rooms);
    const dropdown = list.locator(".osechi-ComboboxDropdown-root");
    const names = () => list.getByRole("option").allTextContents();
    const ticks = () => list.locator("[role=option] svg").count();
    const sent = section.getByTitle("The rooms that are sent", { exact: true });

    await caption(
      browser,
      component,
      "操作の前: 検索の文字は、アプリが Room 2 にしています。",
      still("adds-a-room", target),
    );
    await target.click();
    expect(await target.getAttribute("id")).toBe(roomsButtonId);
    await expect.poll(names).toEqual(rooms.filter((room) => room.startsWith("Room 2")).slice(0, 8));
    await caption(
      browser,
      component,
      "開いた後: 合う 11 部屋のうち、上限の 8 部屋だけが出ます。",
      still("adds-a-room", target, dropdown),
    );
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
    await caption(
      browser,
      component,
      "Room 20 を選んだ後: 検索欄が空になり、一覧が先頭から並びます。",
      still("adds-a-room", target, dropdown),
    );
    await page.keyboard.press("Escape");
    await expect.poll(() => target.getAttribute("aria-expanded")).toBe("false");

    const press = (name: (typeof comboboxPopoverToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click();
    await press("Tick the rooms");
    await press("Let the rooms scroll with the list");
    await target.click();
    await expect.poll(ticks).toBe(1);
    await expect.poll(() => list.locator("[data-scrollarea-viewport]").count()).toBe(0);
    await caption(
      browser,
      component,
      "チェックを出し、スクロール領域を外す設定をオンにした後です。",
    );

    await page.keyboard.press("Escape");
    await section
      .getByRole("combobox", { name: comboboxPopoverNames.reviewer, exact: true })
      .click();
    const reviewers = inSection(page, comboboxPopoverPortals.reviewer).getByRole("option");
    await expect.poll(() => reviewers.allTextContents()).toEqual(["Haru"]);
    await caption(browser, component, "別の例: 検索欄は、はじめから ha が入った状態で開きます。");
  });
});
