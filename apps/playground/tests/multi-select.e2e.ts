import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  multiSelectNames,
  multiSelectPortals,
  type multiSelectSearchToggles,
  multiSelectSectionId,
  type multiSelectToggles,
} from "#/src/sections/multi-select-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { still } from "#/tests/support/still.ts";

const test = base.extend(showsOnly("../src/sections/MultiSelectSection.tsx"));

const component = "MultiSelect";
const portals = Object.values(multiSelectPortals).map((id) => `#${id}`);

type Part = keyof typeof multiSelectNames;
type Toggle = (typeof multiSelectSearchToggles)[number] | (typeof multiSelectToggles)[number];

function partOf(hydrated: Parameters<typeof playwrightPage>[0], part: Part) {
  const page = playwrightPage(hydrated);
  const section = inSection(page, multiSelectSectionId);
  const root = section
    .locator(".osechi-MultiSelect-root")
    .nth(Object.keys(multiSelectNames).indexOf(part));
  const list = inSection(page, multiSelectPortals[part]);
  const field = section.getByRole("combobox", { name: multiSelectNames[part], exact: true });
  const pill = root.locator(".osechi-MultiSelect-pill");
  const box = root.locator(".osechi-MultiSelect-input");
  const shut = async () => {
    await page.keyboard.press("Escape");
    await expect.poll(() => field.getAttribute("aria-expanded")).toBe("false");
  };
  return {
    page,
    section,
    field,
    list,
    pill,
    shut,
    box,
    toTheMiddle: () => box.evaluate((node) => node.scrollIntoView({ block: "center" })),
    clear: root.locator(".osechi-InputClearButton-root"),
    option: (name: string) => list.getByRole("option", { name, exact: true }),
    pills: () => pill.allTextContents(),
    names: () => list.getByRole("option").allTextContents(),
    ticks: () => list.locator("svg").count(),
    press: (name: Toggle) => section.getByRole("button", { name, exact: true }).click(),
    remove: (name: string) =>
      root.getByRole("button", { name: `Remove ${name}`, exact: true }).click(),
  };
}

describe("the multi-selects of the playground", () => {
  test("each press on an option adds a pill or takes it away, and the app can refuse", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, multiSelectSectionId, component, portals);
    const { box, field, option, pills, press, remove, section, shut, toTheMiddle } = partOf(
      hydrated,
      "live",
    );
    await toTheMiddle();
    const heard = section.getByRole("status", { name: "Toppings asked for", exact: true });

    const choosing = still("chooses-several", box);
    await caption(browser, component, "押す前：Nori と Menma のピルがある。", choosing);
    expect(await pills()).toEqual(["Nori", "Menma (sold out)"]);
    await field.click();
    await option("Negi").click();
    await option("Corn").click();
    await expect.poll(pills).toEqual(["Nori", "Menma (sold out)", "Negi", "Corn"]);
    expect(await field.getAttribute("aria-expanded")).toBe("true");
    await caption(
      browser,
      component,
      "Negi と Corn を押した後：ピルが 2 つ増え、一覧は開いたまま。",
      still("chooses-several", box, option("Corn")),
    );
    await option("Negi").click();
    await expect.poll(pills).toEqual(["Nori", "Menma (sold out)", "Corn"]);
    await caption(browser, component, "Negi をもう一度押すと、そのピルが消えた。");
    await shut();

    const removing = still("removes-by-the-pill", box);
    await caption(browser, component, "押す前：Nori のピルに消すボタンがある。", removing);
    await remove("Nori");
    await expect.poll(pills).toEqual(["Menma (sold out)", "Corn"]);
    await caption(
      browser,
      component,
      "ボタンを押した後：Nori が消えた。売り切れの Menma は消せない。",
      removing,
    );

    await press("Refuse the toppings");
    const refusing = still("the-app-refuses", box, heard);
    await caption(browser, component, "断る設定をオンにして、押す前。", refusing);
    await field.click();
    await option("Chashu").click();
    await expect.poll(() => heard.textContent()).toBe("Menma, Corn, Chashu");
    await shut();
    expect(await pills()).toEqual(["Menma (sold out)", "Corn"]);
    await caption(
      browser,
      component,
      "Chashu を押した後：アプリには届くが、ピルは増えない。",
      refusing,
    );
  });

  test("the settings limit, hide, clear and redraw the pills", async ({ browser, hydrated }) => {
    await focusOn(browser, multiSelectSectionId, component, portals);
    const { box, clear, field, names, option, pill, pills, press, section, shut, toTheMiddle } =
      partOf(hydrated, "live");
    await toTheMiddle();
    const heard = section.getByRole("status", { name: "Toppings asked for", exact: true });

    await press("Allow three toppings at most");
    await field.click();
    await caption(
      browser,
      component,
      "3 つまでの設定をオンにして、押す前：まだ 1 つ選べる。",
      still("at-most-a-few", box, option("Chashu")),
    );
    await option("Negi").click();
    await expect.poll(() => option("Chashu").getAttribute("aria-disabled")).toBe("true");
    await caption(
      browser,
      component,
      "Negi を押した後：3 つになり、残りの候補は薄くなって押せない。",
      still("at-most-a-few", box, option("Chashu")),
    );
    await option("Chashu").click({ force: true });
    await expect.poll(() => heard.textContent()).toBe("no more than three");
    expect(await pills()).toHaveLength(3);
    await shut();
    await press("Allow three toppings at most");

    await press("Hide what is chosen");
    await field.click();
    await expect.poll(names).toEqual(["Corn", "Chashu"]);
    await caption(browser, component, "選んだ候補を隠す設定：Corn と Chashu だけが並ぶ。");
    await shut();
    await press("Hide what is chosen");

    const counting = still("pills-for-the-rest", box);
    await caption(browser, component, "設定がオフ：3 つのピルがすべて見える。", counting);
    await press("Show two pills at most");
    await expect.poll(pills).toEqual(["Nori", "Menma (sold out)", "and 1 more"]);
    await caption(
      browser,
      component,
      "ピルは 2 つまでの設定をオン：残りは 1 つのピルにまとまる。",
      counting,
    );
    await press("Show two pills at most");

    const height = async () => (await box.boundingBox())?.height ?? 0;
    const several = await height();
    const lining = still("pills-side-by-side", box);
    await caption(browser, component, "設定がオフ：ピルが 2 行に並ぶ。", lining);
    await press("Keep the pills on one line");
    await expect.poll(height).toBeLessThan(several);
    await caption(browser, component, "1 行にする設定をオン：ピルが縮んで 1 行に収まる。", lining);
    await press("Keep the pills on one line");

    await press("Draw my own pills");
    await expect.poll(() => pill.count()).toBe(0);
    await caption(browser, component, "アプリが描く設定：ピルが青いボタンに変わった。");
    await press("Draw my own pills");

    await press("Let the toppings be cleared");
    const clearing = still("clears-every-value", box);
    await caption(browser, component, "消せる設定をオンにして、押す前：×ボタンが出た。", clearing);
    await clear.click();
    await expect.poll(pills).toEqual([]);
    await caption(browser, component, "×ボタンを押した後：すべてのピルが消えた。", clearing);
  });

  test("typing finds an option, the keys move a pill, and a store changes the values from outside", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, multiSelectSectionId, component, portals);
    const {
      box,
      field,
      list,
      names,
      option,
      page,
      pill,
      pills,
      press,
      section,
      shut,
      ticks,
      toTheMiddle,
    } = partOf(hydrated, "search");
    await toTheMiddle();

    const typing = still("finds-by-typing", box);
    await caption(browser, component, "打つ前：料理の欄に文字はない。", typing);
    await field.pressSequentially("kar");
    await expect.poll(names).toEqual(["Karaage"]);
    await caption(
      browser,
      component,
      "kar と打った後：その文字を含む候補だけが残る。",
      still("finds-by-typing", box, option("Karaage")),
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect.poll(pills).toEqual(["Gyoza", "Kimchi", "Karaage"]);
    expect(await field.inputValue()).toBe("");
    await caption(browser, component, "下矢印と Enter の後：ピルになり、文字は空に戻った。");
    await page.keyboard.press("Backspace");
    await expect.poll(pills).toEqual(["Gyoza", "Kimchi"]);
    await caption(browser, component, "空の欄で Backspace を押すと、最後のピルが消えた。");
    await shut();

    const moving = still("moves-a-pill", box);
    await caption(browser, component, "動かす前：Gyoza、Kimchi の順。", moving);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Alt+ArrowLeft");
    await expect.poll(pills).toEqual(["Kimchi", "Gyoza"]);
    await caption(browser, component, "左矢印、Alt と左矢印の後：Kimchi が前に出た。", moving);
    await pill.first().dragTo(pill.last(), { targetPosition: { x: 60, y: 10 } });
    await expect.poll(pills).toEqual(["Gyoza", "Kimchi"]);
    await caption(browser, component, "ピルをドラッグすると、元の順に戻った。");

    await section.getByRole("button", { name: "Order only edamame", exact: true }).click();
    await expect.poll(pills).toEqual(["Edamame"]);
    await caption(browser, component, "外のボタンを押した後：Edamame だけになった。");

    await press("Move the ticks to the end");
    await press("Line the dishes up");
    await press("Keep the text after a choice");
    await field.fill("a");
    await expect.poll(names).toEqual(["Gyoza", "Karaage", "Edamame"]);
    await expect.poll(ticks).toBe(1);
    await option("Karaage").click();
    await expect.poll(ticks).toBe(2);
    expect(await field.inputValue()).toBe("a");
    await caption(browser, component, "文字を残す設定：選んでも a が残り、印は右に並ぶ。");
    await press("Take the ticks away");
    await field.click();
    await expect.poll(ticks).toBe(0);
    await press("Write the dishes in my way");
    await field.click();
    await expect.poll(names).toContain("Karaage, ordered");
    await caption(browser, component, "候補をアプリが書く設定：選んだものに文字が付く。");
    await press("Find a dish by its first letters");
    await press("Mark the first dish");
    await field.fill("k");
    await expect
      .poll(() => list.locator("[data-combobox-selected]").allTextContents())
      .toEqual(["Karaage, ordered"]);
    expect(await names()).toHaveLength(2);
    await caption(browser, component, "最初の文字で探す設定：k で始まる 2 つだけが残る。");
    await shut();
    await press("Stay shut on the focus");
    await field.focus();
    expect(await field.getAttribute("aria-expanded")).toBe("false");
  });

  test("the form sends every value under one name, and a long list scrolls", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, multiSelectSectionId, component, portals);
    const drinks = partOf(hydrated, "form");
    await drinks.toTheMiddle();
    const sent = () =>
      drinks.section
        .locator("form")
        .evaluate((form) => new FormData(form as HTMLFormElement).get("drinks"));
    const sending = still("sends-the-values", drinks.box);
    expect(await sent()).toBe("Mugicha + Ramune");
    await caption(browser, component, "押す前：送る値は「Mugicha + Ramune」。", sending);
    await drinks.remove("Mugicha");
    await expect.poll(sent).toBe("Ramune");
    await caption(browser, component, "ピルを 1 つ消した後：送る値は「Ramune」だけ。", sending);

    const long = partOf(hydrated, "long");
    await long.field.click();
    await long.page.keyboard.press("ArrowUp");
    const last = long.option("Table 40");
    await expect.poll(() => last.getAttribute("data-combobox-selected")).not.toBeNull();
    await expect.poll(() => last.isVisible()).toBe(true);
    await caption(browser, component, "長い一覧：上矢印で、最後の候補まで動いた。");
  });
});
