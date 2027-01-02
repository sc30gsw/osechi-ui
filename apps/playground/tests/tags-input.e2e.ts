import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  tagsInputNames,
  tagsInputPortals,
  tagsInputSectionId,
  type tagsInputSuggestToggles,
  type tagsInputToggles,
} from "#/src/sections/tags-input-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { still, toTheMiddle } from "#/tests/support/still.ts";

const test = base.extend(showsOnly("../src/sections/TagsInputSection.tsx"));

const component = "TagsInput";
const portals = Object.values(tagsInputPortals).map((id) => `#${id}`);

type Part = keyof typeof tagsInputNames;
type Toggle = (typeof tagsInputSuggestToggles)[number] | (typeof tagsInputToggles)[number];

function partOf(hydrated: Parameters<typeof playwrightPage>[0], part: Part) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, tagsInputSectionId);
  const root = section
    .locator(".osechi-TagsInput-root")
    .nth(Object.keys(tagsInputNames).indexOf(part));
  const list = inSection(page, tagsInputPortals[part]);
  const field = section.getByRole("combobox", { name: tagsInputNames[part], exact: true });
  const pill = root.locator(".osechi-TagsInput-pill");
  const box = root.locator(".osechi-TagsInput-input");
  return {
    page,
    section,
    field,
    list,
    pill,
    box,
    toTheMiddle: () => toTheMiddle(box),
    clear: root.locator(".osechi-InputClearButton-root"),
    heard: section.getByRole("status", { name: "Labels asked for", exact: true }),
    option: (name: string) => list.getByRole("option", { name, exact: true }),
    pills: () => pill.allTextContents(),
    names: () => list.getByRole("option").allTextContents(),
    press: (name: Toggle) => section.getByRole("button", { name, exact: true }).click(),
    remove: (name: string) =>
      root.getByRole("button", { name: `Remove ${name}`, exact: true }).click(),
  };
}

describe("the tags inputs of the playground", () => {
  test("a text becomes a tag by Enter, a comma or the way out, and the app can refuse", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, tagsInputSectionId, component, portals);
    const { box, field, heard, page, pills, press, remove, toTheMiddle } = partOf(hydrated, "live");
    await toTheMiddle();

    const typing = still("types-a-tag", box);
    await field.pressSequentially("Soup");
    await caption(browser, component, "Enter を押す前：Soup は、まだただの文字。", typing);
    expect(await pills()).toEqual(["Quick", "Winter"]);
    await page.keyboard.press("Enter");
    await expect.poll(pills).toEqual(["Quick", "Winter", "Soup"]);
    expect(await field.inputValue()).toBe("");
    await caption(
      browser,
      component,
      "Enter を押した後：Soup がタグになり、欄は空に戻った。",
      typing,
    );

    const parting = still("a-comma-ends-a-tag", box);
    await field.pressSequentially("Spicy");
    await caption(browser, component, "コンマを打つ前：Spicy は、まだただの文字。", parting);
    await page.keyboard.press(",");
    await expect.poll(pills).toEqual(["Quick", "Winter", "Soup", "Spicy"]);
    await caption(browser, component, "コンマを打った後：Spicy もタグになった。", parting);

    const removing = still("removes-a-tag", box);
    await caption(browser, component, "消す前：タグが 4 つある。", removing);
    await page.keyboard.press("Backspace");
    await expect.poll(pills).toEqual(["Quick", "Winter", "Soup"]);
    await remove("Quick");
    await expect.poll(pills).toEqual(["Winter", "Soup"]);
    await caption(
      browser,
      component,
      "Backspace で Spicy が、×ボタンで Quick が消えた後。",
      removing,
    );

    const leaving = still("adds-the-text-on-leaving", box);
    await field.pressSequentially("Hot");
    await caption(browser, component, "欄を離れる前：Hot は、まだただの文字。", leaving);
    await page.keyboard.press("Tab");
    await expect.poll(pills).toEqual(["Winter", "Soup", "Hot"]);
    await caption(browser, component, "欄を離れた後：Hot もタグになった。", leaving);

    await press("Refuse the labels");
    const refusing = still("the-app-refuses-a-tag", box, heard);
    await field.fill("Cold");
    await caption(browser, component, "断る設定をオンにして、Enter を押す前。", refusing);
    await page.keyboard.press("Enter");
    await expect.poll(() => heard.textContent()).toBe("Winter, Soup, Hot, Cold");
    expect(await pills()).toEqual(["Winter", "Soup", "Hot"]);
    await caption(
      browser,
      component,
      "Enter を押した後：アプリには届くが、タグは増えない。",
      refusing,
    );
  });

  test("the settings limit, repeat, split, clear and redraw the tags", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, tagsInputSectionId, component, portals);
    const { box, clear, field, heard, page, pill, pills, press, toTheMiddle } = partOf(
      hydrated,
      "live",
    );
    await toTheMiddle();

    const repeating = still("the-same-tag-twice", box, heard);
    await field.fill("quick");
    await page.keyboard.press("Enter");
    await expect.poll(() => heard.textContent()).toBe("quick again");
    expect(await pills()).toEqual(["Quick", "Winter"]);
    await caption(browser, component, "設定がオフ：同じ言葉の quick は加わらない。", repeating);
    await press("Let a label be there twice");
    await field.fill("quick");
    await page.keyboard.press("Enter");
    await expect.poll(pills).toEqual(["Quick", "Winter", "quick"]);
    await caption(browser, component, "重複を許す設定をオン：quick が加わった。", repeating);
    await press("Let a label be there twice");

    await press("Tell capitals apart");
    await toTheMiddle();
    const capitals = still("tells-capitals-apart", box);
    await field.fill("WINTER");
    await caption(browser, component, "大文字を区別する設定で、Enter を押す前。", capitals);
    await page.keyboard.press("Enter");
    await expect.poll(pills).toEqual(["Quick", "Winter", "quick", "WINTER"]);
    await caption(browser, component, "Enter を押した後：WINTER は別のタグになった。", capitals);
    await press("Tell capitals apart");

    await press("Allow four labels at most");
    await toTheMiddle();
    const full = still("holds-four-tags", box, heard);
    await field.fill("Soup");
    await caption(browser, component, "4 つまでの設定で、Enter を押す前。", full);
    await page.keyboard.press("Enter");
    await expect.poll(() => heard.textContent()).toBe("no room for Soup");
    expect(await pills()).toHaveLength(4);
    expect(await field.inputValue()).toBe("Soup");
    await caption(browser, component, "Enter を押した後：5 つ目は加わらず、文字は残る。", full);
    await field.fill("");
    await press("Allow four labels at most");

    const counting = still("tags-for-the-rest", box);
    await caption(browser, component, "設定がオフ：4 つのタグがすべて見える。", counting);
    await press("Show two labels at most");
    await expect.poll(pills).toEqual(["Quick", "Winter", "and 2 more"]);
    await caption(
      browser,
      component,
      "タグは 2 つまでの設定をオン：残りは 1 つにまとまる。",
      counting,
    );
    await press("Show two labels at most");

    await press("End a label with a space");
    await toTheMiddle();
    const spacing = still("a-space-ends-a-tag", box);
    await field.pressSequentially("Hot");
    await caption(browser, component, "空白で区切る設定で、空白を打つ前。", spacing);
    await page.keyboard.press(" ");
    await expect.poll(pills).toEqual(["Quick", "Winter", "quick", "WINTER", "Hot"]);
    await caption(browser, component, "空白を打った後：Hot がタグになった。", spacing);
    await press("End a label with a space");

    await toTheMiddle();
    const drawing = still("draws-its-own-tags", box);
    await caption(browser, component, "設定がオフ：いつものタグ。", drawing);
    await press("Draw my own labels");
    await toTheMiddle();
    await expect.poll(() => pill.count()).toBe(0);
    await caption(
      browser,
      component,
      "アプリが描く設定をオン：タグが青いボタンに変わった。",
      drawing,
    );
    await press("Draw my own labels");

    await press("Leave the text on the way out");
    await toTheMiddle();
    const staying = still("leaves-the-text", box);
    await field.fill("Later");
    await caption(browser, component, "離れても加えない設定で、欄を離れる前。", staying);
    await page.keyboard.press("Tab");
    expect(await pills()).toHaveLength(5);
    expect(await field.inputValue()).toBe("Later");
    await caption(browser, component, "欄を離れた後：Later は文字のまま残る。", staying);

    await press("Let the labels be cleared");
    const clearing = still("clears-every-tag", box);
    await caption(browser, component, "消せる設定をオンにして、押す前：×ボタンが出た。", clearing);
    await clear.click();
    await expect.poll(pills).toEqual([]);
    await caption(browser, component, "×ボタンを押した後：すべてのタグが消えた。", clearing);
  });

  test("a list offers what is no tag yet, and a store checks each tag", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, tagsInputSectionId, component, portals);
    const suggest = partOf(hydrated, "suggest");
    await suggest.toTheMiddle();
    await suggest.field.click();
    await expect.poll(suggest.names).toEqual(["Shoyu", "Ponzu", "Yuzu", "Shichimi"]);
    await settled(playwrightPage(hydrated));
    await caption(
      browser,
      component,
      "Shoyu を押す前：一覧に調味料が並ぶ。",
      still("chooses-from-the-list", suggest.box, suggest.option("Shoyu")),
    );
    await suggest.option("Shoyu").click();
    await expect.poll(suggest.pills).toEqual(["Shoyu"]);
    await expect.poll(suggest.names).toEqual(["Ponzu", "Yuzu", "Shichimi", "Sansho"]);
    await settled(playwrightPage(hydrated));
    await caption(
      browser,
      component,
      "Shoyu を押した後：タグになり、一覧から消えた。",
      still("chooses-from-the-list", suggest.box, suggest.list.getByRole("listbox")),
    );
    const list = suggest.list.getByRole("listbox");
    const finding = still("finds-by-first-letters", suggest.box, list);
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "設定がオフで、打つ前：4 つが並ぶ。", finding);
    await suggest.press("Find a seasoning by its first letters");
    await suggest.press("Mark the first seasoning");
    await suggest.press("Write the seasonings in my way");
    await suggest.toTheMiddle();
    await suggest.field.click();
    await suggest.field.pressSequentially("s");
    await expect.poll(suggest.names).toEqual(["A pinch of Shichimi", "A pinch of Sansho"]);
    await expect
      .poll(() => suggest.list.locator("[data-combobox-selected]").allTextContents())
      .toEqual(["A pinch of Shichimi"]);
    await settled(playwrightPage(hydrated));
    await caption(
      browser,
      component,
      "設定をオンにして s と打った後：s で始まる 2 つだけが残る。",
      finding,
    );
    await suggest.page.keyboard.press("Enter");
    await expect.poll(suggest.pills).toEqual(["Shoyu", "Shichimi"]);
    await suggest.page.keyboard.press("Escape");

    const moving = still("moves-a-tag", suggest.box);
    await caption(browser, component, "動かす前：Shoyu、Shichimi の順。", moving);
    await suggest.page.keyboard.press("ArrowLeft");
    await suggest.page.keyboard.press("Alt+ArrowLeft");
    await expect.poll(suggest.pills).toEqual(["Shichimi", "Shoyu"]);
    await caption(browser, component, "左矢印、Alt と左矢印の後：Shichimi が前に出た。", moving);

    const mail = partOf(hydrated, "mail");
    await mail.toTheMiddle();
    const checking = still("a-store-checks-each-tag", mail.box);
    await mail.field.fill("nobody");
    await caption(browser, component, "Enter を押す前：nobody はアドレスではない。", checking);
    await mail.page.keyboard.press("Enter");
    await expect.poll(() => mail.heard.textContent()).toBe("no address: nobody");
    expect(await mail.pills()).toEqual(["ume@example.com"]);
    await caption(
      browser,
      component,
      "Enter を押した後：アプリの決まりに合わず、タグにならない。",
      checking,
    );
    await mail.field.fill("");
    const outside = still("adds-from-outside", mail.box);
    await caption(browser, component, "外のボタンを押す前：アドレスは 1 つ。", outside);
    await mail.section.getByRole("button", { name: "Invite two more", exact: true }).click();
    await expect
      .poll(mail.pills)
      .toEqual(["ume@example.com", "matsu@example.com", "take@example.com"]);
    await caption(browser, component, "外のボタンを押した後：2 つのアドレスが加わった。", outside);
  });

  test("the form sends every tag under one name, and a long list scrolls", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, tagsInputSectionId, component, portals);
    const { box, field, list, option, page, remove, section, toTheMiddle } = partOf(
      hydrated,
      "form",
    );
    await toTheMiddle();
    const sent = () =>
      section
        .locator("form")
        .evaluate((form) => new FormData(form as HTMLFormElement).get("allergies"));
    const sending = still("sends-the-tags", box);
    expect(await sent()).toBe("Soba + Ebi");
    await caption(browser, component, "押す前：送る値は「Soba + Ebi」。", sending);
    await remove("Soba");
    await expect.poll(sent).toBe("Ebi");
    await caption(browser, component, "タグを 1 つ消した後：送る値は「Ebi」だけ。", sending);

    await field.click();
    const reaching = still("reaches-the-last-option", list.locator(".osechi-TagsInput-dropdown"));
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "上矢印を押す前：長い一覧の先頭が見える。", reaching);
    await page.keyboard.press("ArrowUp");
    const last = option("Spice 40");
    await expect.poll(() => last.getAttribute("data-combobox-selected")).not.toBeNull();
    await expect.poll(() => last.isVisible()).toBe(true);
    await settled(playwrightPage(hydrated));
    await caption(browser, component, "上矢印を押した後：最後の候補まで動いた。", reaching);
  });
});
