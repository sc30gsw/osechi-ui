import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  mentionsNames,
  mentionsPortals,
  mentionsSectionId,
  type mentionsToggles,
} from "#/src/sections/mentions-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { settled } from "#/tests/support/settled.ts";
import { still } from "#/tests/support/still.ts";

const test = base.extend(showsOnly("../src/sections/MentionsSection.tsx"));

const component = "Mentions";
const portals = Object.values(mentionsPortals).map((id) => `#${id}`);

function partOf(hydrated: Parameters<typeof playwrightPage>[0], part: keyof typeof mentionsNames) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, mentionsSectionId);
  const root = section
    .locator(".osechi-Mentions-root")
    .nth(Object.keys(mentionsNames).indexOf(part));
  const portal = inSection(page, mentionsPortals[part]);
  const box = root.locator(".osechi-Mentions-input");
  const list = portal.locator(".osechi-Mentions-dropdown");
  const field = section.getByLabel(mentionsNames[part], { exact: true });
  const mark = root.locator(".osechi-Mentions-highlight");
  return {
    page,
    section,
    root,
    box,
    list,
    field,
    mark,
    heard: section.getByRole("status", { name: "The app heard", exact: true }),
    ghost: root.locator(".osechi-Mentions-inlineSuggestionText"),
    middle: () => box.evaluate((node) => node.scrollIntoView({ block: "center" })),
    names: () => portal.getByRole("option").allTextContents(),
    marks: () => mark.allTextContents(),
    option: (name: string) => portal.getByRole("option", { name, exact: true }),
    typesAtTheEnd: async (text: string) => {
      await field.focus();
      await page.keyboard.press("ControlOrMeta+End");
      await page.keyboard.type(text);
    },
    press: (name: (typeof mentionsToggles)[number]) =>
      section.getByRole("button", { name, exact: true }).click(),
  };
}

describe("the mentions of the playground", () => {
  test("a name is suggested, chosen, taken away whole and brought back, and the app can refuse", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, mentionsSectionId, component, portals);
    const {
      box,
      field,
      heard,
      list,
      mark,
      marks,
      middle,
      names,
      option,
      page,
      press,
      typesAtTheEnd,
    } = partOf(hydrated, "live");
    await middle();

    const naming = still("names-a-person", box, list);
    await caption(
      browser,
      component,
      "打つ前：Ume Sato だけに色が付いている。",
      still("names-a-person", box),
    );
    await typesAtTheEnd("@m");
    await expect.poll(names).toEqual(["Ume Sato", "Matsu Ito", "Take Mori", "José Mori"]);
    await page.keyboard.type("a");
    await expect.poll(names).toEqual(["Matsu Ito"]);
    await settled(page);
    await caption(browser, component, "@ma と打った後：名前に ma を含む人が並ぶ。", naming);
    await option("Matsu Ito").click();
    await expect.poll(() => field.inputValue()).toBe("Hey Ume Sato, Matsu Ito");
    await expect.poll(marks).toEqual(["Ume Sato", "Matsu Ito"]);
    await expect.poll(() => heard.textContent()).toBe("Hey @[Ume Sato](ume), @[Matsu Ito](matsu)");
    await caption(
      browser,
      component,
      "押した後：名前が文に入り、色が付いた。",
      still("names-a-person", box),
    );

    const tagging = still("another-sign", box, list);
    await caption(browser, component, "# を打つ前。", still("another-sign", box));
    await page.keyboard.type(" #d");
    await expect.poll(names).toEqual(["docs", "design"]);
    await settled(page);
    await caption(browser, component, "#d と打った後：人ではなく札の名前が並ぶ。", tagging);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(marks).toEqual(["Ume Sato", "Matsu Ito", "#design"]);
    const coloursOf = (at: number) =>
      mark.nth(at).evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(await coloursOf(2)).not.toBe(await coloursOf(0));
    await caption(
      browser,
      component,
      "下矢印と Enter の後：別の色で design が入った。",
      still("another-sign", box),
    );

    const erasing = still("goes-whole", box);
    await caption(browser, component, "Backspace を押す前：#design がある。", erasing);
    await page.keyboard.press("Backspace");
    await expect.poll(() => field.inputValue()).toBe("Hey Ume Sato, Matsu Ito ");
    await caption(browser, component, "1 回押した後：#design が丸ごと消えた。", erasing);
    await page.keyboard.press("Control+z");
    await expect.poll(marks).toEqual(["Ume Sato", "Matsu Ito", "#design"]);
    await caption(browser, component, "元に戻すキーの後：#design が戻った。", erasing);

    await press("Refuse the comment");
    await middle();
    const refusing = still("the-app-refuses", box, heard);
    await caption(browser, component, "断る設定をオンにして、打つ前。", refusing);
    await typesAtTheEnd("!");
    await expect.poll(() => heard.textContent()).toContain("design)!");
    await expect.poll(() => field.inputValue()).toBe("Hey Ume Sato, Matsu Ito #design");
    await caption(browser, component, "! と打った後：アプリには届くが、欄は変わらない。", refusing);
  });

  test("the settings change where the names are suggested and how the field looks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, mentionsSectionId, component, portals);
    const {
      box,
      field,
      ghost,
      list,
      mark,
      marks,
      middle,
      names,
      page,
      press,
      root,
      typesAtTheEnd,
    } = partOf(hydrated, "live");
    await middle();
    const placed = async () => {
      const [around, at] = await Promise.all([box.boundingBox(), list.boundingBox()]);
      if (around === null || at === null) throw new Error("the list or the field has no box");
      return { fromTheLeft: at.x - around.x, isAbove: at.y < around.y };
    };
    const asks = async () => {
      await middle();
      await typesAtTheEnd("@");
      await expect.poll(names).toContain("Take Mori");
      await expect.poll(() => list.isVisible()).toBe(true);
    };
    const leaves = async () => {
      await page.keyboard.press("Backspace");
      await expect.poll(() => list.isVisible()).toBe(false);
    };

    const placing = still("where-the-list-is", box, list);
    await asks();
    await expect.poll(async () => (await placed()).fromTheLeft).toBeGreaterThan(60);
    await settled(page);
    await caption(browser, component, "設定がオフ：一覧は @ のすぐ下に出る。", placing);
    await leaves();
    await press("Line the list up with the field");
    await asks();
    await expect.poll(async () => Math.abs((await placed()).fromTheLeft)).toBeLessThan(2);
    await settled(page);
    await caption(
      browser,
      component,
      "欄にそろえる設定をオン：一覧は欄の左端にそろった。",
      placing,
    );
    await leaves();
    await press("Line the list up with the field");
    await press("Put the list above");
    await asks();
    await expect.poll(async () => (await placed()).isAbove).toBe(true);
    await settled(page);
    await caption(browser, component, "上に出す設定をオン：一覧は @ の上に出た。", placing);
    await leaves();
    await press("Put the list above");

    const nobody = still("nobody-found", box, list);
    await asks();
    await settled(page);
    await caption(browser, component, "@ だけを打った時：全員が並ぶ。", nobody);
    await page.keyboard.type("zz");
    await expect.poll(() => list.textContent()).toBe("Nobody of that name");
    await settled(page);
    await caption(browser, component, "zz と続けた後：見つからないと伝える。", nobody);
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await leaves();

    await press("Suggest in the text");
    await middle();
    const pale = still("suggests-in-the-text", box);
    await caption(browser, component, "文の中に出す設定をオンにして、打つ前。", pale);
    await typesAtTheEnd("@ta");
    await expect.poll(() => ghost.textContent()).toBe("ke Mori");
    await caption(browser, component, "@ta と打った後：続きの ke Mori が薄く出た。", pale);
    await page.keyboard.press("Tab");
    await expect.poll(() => field.inputValue()).toBe("Hey Ume Sato, Take Mori");
    await caption(browser, component, "Tab を押した後：Take Mori が入った。", pale);
    await page.keyboard.press("Backspace");
    await press("Suggest in the text");

    const signing = still("shows-the-sign", box);
    await middle();
    await caption(browser, component, "設定がオフ：名前だけが見える。", signing);
    await press("Show the sign before a name");
    await middle();
    await expect.poll(marks).toEqual(["@Ume Sato"]);
    await caption(browser, component, "@ も見せる設定をオン：名前の前に @ が付いた。", signing);
    await press("Show the sign before a name");

    const drawing = still("draws-its-own-names", box);
    await middle();
    await caption(browser, component, "設定がオフ：いつもの色の名前。", drawing);
    await press("Draw my own names");
    await middle();
    await expect.poll(() => mark.locator("span").count()).toBe(1);
    await caption(browser, component, "アプリが描く設定をオン：下線の付いた緑の名前。", drawing);
    await press("Draw my own names");

    const looking = still("how-the-field-looks", root);
    await middle();
    await caption(browser, component, "設定がオフ：いつもの欄。", looking);
    await press("Say the comment is missing");
    await middle();
    await expect.poll(() => root.textContent()).toContain("Write a comment");
    await caption(
      browser,
      component,
      "誤りを伝える設定をオン：枠が赤くなり、理由が出た。",
      looking,
    );
    await press("Say the comment is missing");
    const letters = () =>
      field.evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
    const small = await letters();
    await press("Enlarge the comment");
    await middle();
    await expect.poll(letters).toBeGreaterThan(small);
    await caption(browser, component, "大きくする設定をオン：文字も余白も大きい。", looking);
    await press("Enlarge the comment");
    await press("Write on one line");
    await middle();
    await expect.poll(() => field.evaluate((node) => node.tagName)).toBe("INPUT");
    await caption(browser, component, "1 行の設定をオン：1 行の欄になった。", looking);
    await press("Write on one line");

    const growing = still("rows", box);
    await middle();
    const lines = Array.from({ length: 6 }, (_, line) => `Line ${line + 1}`);
    const height = async () => (await box.boundingBox())?.height ?? 0;
    const atFirst = await height();
    await caption(browser, component, "改行する前：2 行の高さ。", growing);
    for (const line of lines) {
      await typesAtTheEnd(line);
      await page.keyboard.press("Shift+Enter");
    }
    await expect.poll(height).toBeGreaterThan(atFirst * 2);
    const grown = await height();
    await middle();
    await caption(browser, component, "6 行書いた後：すべてが見える高さに伸びた。", growing);
    await press("Show four rows at most");
    await middle();
    await expect.poll(height).toBeLessThan(grown);
    await caption(browser, component, "4 行までの設定をオン：低くなり、中で動かせる。", growing);
    await press("Show four rows at most");

    const reading = still("only-shows", box);
    await middle();
    await caption(browser, component, "設定がオフ：打てる欄。", reading);
    await press("Only show the comment");
    await middle();
    await expect.poll(() => field.getAttribute("readonly")).not.toBeNull();
    await typesAtTheEnd("@");
    expect(await names()).toEqual([]);
    await caption(
      browser,
      component,
      "見せるだけの設定をオン：打っても変わらず、一覧も出ない。",
      reading,
    );
  });

  test("the office answers later or fails, and the form sends the names", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, mentionsSectionId, component, portals);
    const { box, field, list, middle, names, page, press, section, typesAtTheEnd } = partOf(
      hydrated,
      "office",
    );
    await middle();
    const sent = () =>
      section
        .locator("form")
        .evaluate((form) => new FormData(form as HTMLFormElement).get("receivers"));
    const waiting = still("answers-later", box, list);
    await caption(browser, component, "打つ前：空の欄。", still("answers-later", box));
    await typesAtTheEnd("@t");
    await expect.poll(() => list.textContent()).toBe("Asking the office…");
    await expect.poll(names).toEqual(["Take Mori"]);
    await settled(page);
    await caption(browser, component, "@t と打った後：返事が届き、Take Mori が並んだ。", waiting);
    await page.keyboard.press("Enter");
    await expect.poll(() => field.inputValue()).toBe("Take Mori ");
    expect(await sent()).toBe("@[Take Mori](take) ");
    await caption(
      browser,
      component,
      "Enter の後：名前と空白が入った。送る値は「@[Take Mori](take) 」。",
      still("answers-later", box),
    );

    await press("Let the office fail");
    await middle();
    const failing = still("the-office-fails", box, list);
    await caption(
      browser,
      component,
      "失敗する設定をオンにして、打つ前。",
      still("the-office-fails", box),
    );
    await typesAtTheEnd("@u");
    await expect.poll(() => list.textContent()).toBe("The office does not answer");
    await settled(page);
    await caption(browser, component, "@u と打った後：返事がないと伝える。", failing);
  });
});
