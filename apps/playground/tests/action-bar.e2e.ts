import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "ActionBar";
const test = base.extend(showsOnly("../src/sections/ActionBarSection.tsx"));

type Page = ReturnType<typeof playwrightPage>;

const partsOf = (page: Page) => {
  const section = inSection(page, "action-bar");
  const portal = inSection(page, "action-bar-portal");
  const bar = portal.getByTestId("orders-bar");
  return {
    section,
    drafts: section.getByRole("group", { name: "Chosen drafts", exact: true }),
    bar,
    toggle: (name: string) => section.getByRole("button", { name, exact: true }).click(),
    choose: (order: string) => section.getByRole("checkbox", { name: order, exact: true }).click(),
    tea: section.getByRole("checkbox", { name: "Tea", exact: true }),
    chosen: () => section.getByRole("checkbox", { checked: true }).count(),
    said: () => portal.getByRole("status").textContent(),
    note: bar.getByRole("textbox", { name: "Note", exact: true }),
    clear: bar.getByRole("button", { name: "Clear the choice", exact: true }),
    remove: bar.getByRole("button", { name: "Delete", exact: true }),
    gaps: () =>
      bar.evaluate((root) => {
        const { left, right, bottom } = root.getBoundingClientRect();
        const { clientWidth, clientHeight } = document.documentElement;
        return {
          left: Math.round(left),
          right: Math.round(clientWidth - right),
          bottom: Math.round(clientHeight - bottom),
        };
      }),
  };
};

const comesToRest = async (part: ReturnType<typeof partsOf>["bar"]) => {
  await part.waitFor();
  await expect
    .poll(() =>
      part.evaluate((element) => {
        let seen = document.getAnimations().length === 0;
        for (let at: Element | null = element; at !== null; at = at.parentElement) {
          seen &&= getComputedStyle(at).opacity === "1";
        }
        return seen;
      }),
    )
    .toBe(true);
};

describe("the bar of the chosen orders", () => {
  test("comes in at the first choice, tells the number, and its close button clears the choice", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "action-bar", component);
    const { bar, choose, chosen, said, clear, gaps, tea } = partsOf(playwrightPage(hydrated));

    await caption(browser, component, "選ぶ前：バーは出ていない。", {
      image: "choose-and-clear",
      parts: [tea],
    });
    expect(await bar.count()).toBe(0);
    expect(await said()).toBe("");

    await choose("Tea");
    await comesToRest(bar);
    const chosenOnes = { image: "choose-and-clear", parts: [bar] };
    await caption(browser, component, "選んだ後：下の中央にバーが出た。", chosenOnes);
    expect(await said()).toBe("1 chosen");
    await expect.poll(async () => (await gaps()).bottom).toBe(30);
    const { left, right } = await gaps();
    expect(Math.abs(left - right)).toBeLessThanOrEqual(1);

    await choose("Rice");
    await expect.poll(said).toBe("2 chosen");
    await caption(browser, component, "もう一つ選んだ後：バーの数が 2 になった。", chosenOnes);

    await clear.click();
    await expect.poll(() => bar.count()).toBe(0);
    await caption(browser, component, "閉じるボタンを押した後：バーが消え、選択も外れた。", {
      image: "choose-and-clear",
      parts: [tea],
    });
    expect(await chosen()).toBe(0);
    expect(await said()).toBe("");
  });

  test("closes on Escape only with that setting, and leaves the key to an open dialog", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "action-bar", component);
    const page = playwrightPage(hydrated);
    const { bar, choose, toggle, remove, tea } = partsOf(page);
    const dialog = inSection(page, "action-bar-question").getByRole("dialog", {
      name: "Delete the orders?",
      exact: true,
    });

    await choose("Tea");
    await comesToRest(bar);
    const ignored = { image: "escape-without-it", parts: [bar] };
    await caption(browser, component, "Escape を押す前：設定はオフで、バーが出ている。", ignored);
    await page.keyboard.press("Escape");
    await caption(browser, component, "Escape を押した後：バーは残っている。", ignored);
    expect(await bar.isVisible()).toBe(true);

    await toggle("Close on Escape");
    await remove.click();
    await comesToRest(dialog);
    await caption(browser, component, "設定をオンにして確認を開いた。Escape を押す前。", {
      image: "escape-in-a-dialog",
      parts: [dialog],
    });
    await page.keyboard.press("Escape");
    await expect.poll(() => dialog.isVisible()).toBe(false);
    await caption(browser, component, "Escape を押した後：確認だけが閉じ、バーは残っている。", {
      image: "escape-in-a-dialog",
      parts: [bar],
    });
    expect(await bar.isVisible()).toBe(true);

    await page.keyboard.press("Escape");
    await expect.poll(() => bar.count()).toBe(0);
    await caption(browser, component, "もう一度 Escape を押した後：バーも閉じた。", {
      image: "escape-in-a-dialog",
      parts: [tea],
    });
  });

  test("goes to the left, takes a line around it, slides up, and keeps its note while it is closed", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "action-bar", component);
    const { bar, choose, toggle, gaps, note, clear } = partsOf(playwrightPage(hydrated));
    const border = () => bar.evaluate((root) => getComputedStyle(root).borderTopWidth);

    await choose("Tea");
    await comesToRest(bar);
    const placed = { image: "place-and-line", parts: [bar] };
    await caption(browser, component, "At the left を押す前：バーは中央にある。", placed);
    await toggle("At the left");
    await expect.poll(gaps).toMatchObject({ bottom: 20, left: 20 });
    await caption(browser, component, "押した後：バーが左下へ移った。", placed);

    expect(await border()).toBe("0px");
    await toggle("With a line around");
    await expect.poll(border).toBe("1px");
    await caption(browser, component, "With a line around を押した後：バーに枠線が出た。", placed);

    await toggle("Slide up");
    await note.fill("Call first");
    const noted = { image: "keep-the-note", parts: [note] };
    await caption(browser, component, "閉じる前：バーの中にメモを書いた。", noted);
    await clear.click();
    await expect.poll(() => bar.count()).toBe(0);
    await choose("Tea");
    await comesToRest(bar);
    await caption(browser, component, "閉じて開き直した後：書いたメモは消えた。", noted);
    expect(await note.inputValue()).toBe("");

    await toggle("Keep the note");
    await note.fill("Call first");
    await clear.click();
    await expect.poll(() => bar.isVisible()).toBe(false);
    expect(await bar.count()).toBe(1);
    await choose("Tea");
    await comesToRest(bar);
    await caption(
      browser,
      component,
      "Keep the note をオンにして開き直した後：メモが残っている。",
      noted,
    );
    expect(await note.inputValue()).toBe("Call first");
  });

  test("one placed in a card closes, unless its button is held, and comes back with the next choice", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "action-bar", component);
    const { drafts, toggle, section } = partsOf(playwrightPage(hydrated));
    const close = drafts.getByRole("button", { name: "Close", exact: true });
    const again = section.getByRole("button", { name: "Choose the drafts again", exact: true });

    await drafts.scrollIntoViewIfNeeded();
    const carded = { image: "bar-in-a-card", parts: [drafts] };
    await caption(browser, component, "押す前：カードの下にバーがある。", carded);
    await toggle("Hold the drafts");
    await expect.poll(() => close.isDisabled()).toBe(true);
    await caption(
      browser,
      component,
      "Hold the drafts を押した後：閉じるボタンは押せない。",
      carded,
    );
    await toggle("Hold the drafts");
    await expect.poll(() => close.isDisabled()).toBe(false);
    await caption(browser, component, "もう一度押した後：閉じるボタンを押せる。", carded);
    await close.click();
    await expect.poll(() => drafts.count()).toBe(0);
    await caption(browser, component, "閉じるボタンを押した後：カードのバーが消えた。", {
      image: "bar-in-a-card",
      parts: [again],
    });
    await again.click();
    await comesToRest(drafts);
    await caption(browser, component, "選び直した後：カードの下にバーが戻った。", carded);
  });
});
