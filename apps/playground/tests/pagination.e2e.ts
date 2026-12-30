import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { colourVariantsNames } from "#/src/sections/colour-variants-setups.ts";
import { listHooksNames } from "#/src/sections/list-hooks-setups.ts";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { textOf } from "#/tests/support/text-box.ts";

const component = "Pagination";
const test = base.extend(showsOnly("../src/sections/PaginationSection.tsx"));
const { previous, next } = listHooksNames;
const { yellow } = colourVariantsNames;

type Setting = {
  readonly name: string;
  readonly before: string;
  readonly after: string;
  readonly reads: () => Promise<unknown>;
  readonly from: unknown;
  readonly to: unknown;
  readonly stays?: true;
};

describe("Pagination in a freshly hydrated page", () => {
  test("a press moves the page, focus goes to the active page at each end, and each setting changes the pagination", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pagination", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "pagination");
    const results = section.getByRole("navigation", { name: "Search results", exact: true });
    const control = (name: string) => results.getByRole("button", { name, exact: true });
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };
    const shownParts = textOf(results.locator(":scope > *"));
    const heard = textOf(section.getByText(/^Page \d+, last arrow/));
    const drawn = () =>
      results.evaluate((nav) =>
        [...nav.querySelectorAll('button, a, [aria-hidden="true"]:not(svg)')]
          .filter((each) => each.checkVisibility())
          .map((each) => each.getAttribute("aria-label") ?? (each.textContent || "-"))
          .join(" "),
      );
    const active = () =>
      results.evaluate((nav) => nav.querySelector('[aria-current="page"]')?.textContent);
    const styleOf = (name: string, property: string) =>
      control(name).evaluate(
        (element, wanted) => getComputedStyle(element).getPropertyValue(wanted),
        property,
      );
    const focused = () => page.evaluate(() => document.activeElement?.textContent);

    await tell(
      "4 を押す前：今のページは 1 で、前へ戻る矢印は押せない。",
      "press-a-page",
      control(previous),
      shownParts,
      heard,
    );
    expect(await drawn()).toBe("Previous page 1 2 3 4 5 - 20 Next page");
    expect(await control(previous).isDisabled()).toBe(true);

    await control("4").click();
    await tell(
      "4 を押した後：今のページが 4 になり、前へ戻る矢印が押せる。",
      "press-a-page",
      control(previous),
      shownParts,
      heard,
    );
    await expect.poll(active).toBe("4");
    await section.getByText("Page 4, last arrow: nothing", { exact: true }).waitFor();
    expect(await control(previous).isDisabled()).toBe(false);

    await control(next).focus();
    await tell(
      "Enter を押す前：今のページは 4 で、次への矢印にフォーカスがある。",
      "enter-on-next",
      control(next),
      shownParts,
      heard,
    );
    await page.keyboard.press("Enter");
    await tell(
      "Enter を押した後：5 ページ目に進み、アプリに next と届いた。",
      "enter-on-next",
      control(next),
      shownParts,
      heard,
    );
    await section.getByText("Page 5, last arrow: next", { exact: true }).waitFor();

    const settings: readonly Setting[] = [
      {
        name: "Edges",
        before: "最初と最後への矢印はない。",
        after: "最初と最後への矢印が両端に付いた。",
        reads: drawn,
        from: "Previous page 1 - 4 5 6 - 20 Next page",
        to: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        stays: true,
      },
      {
        name: "No arrows",
        before: "番号の両側に、前と次への矢印がある。",
        after: "前と次への矢印が消えた。",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page 1 - 4 5 6 - 20 Last page",
      },
      {
        name: "No numbers",
        before: "番号が並ぶ。",
        after: "番号が消え、矢印だけが残った。",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page Previous page Next page Last page",
      },
      {
        name: "Two siblings",
        before: "5 の両側に、番号が 1 つずつ並ぶ。",
        after: "5 の両側に、番号が 2 つ以上並んだ。",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page Previous page 1 2 3 4 5 6 7 - 20 Next page Last page",
      },
      {
        name: "Two boundaries",
        before: "両端の番号は 1 つずつ。",
        after: "両端の番号が 2 つずつになった。",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "First page Previous page 1 2 3 4 5 6 - 19 20 Next page Last page",
      },
      {
        name: "Start at 5",
        before: "最初のページは 1 なので、最初への矢印を押せる。",
        after: "最初のページが 5 になり、最初への矢印を押せない。",
        reads: () => control("First page").isDisabled(),
        from: false,
        to: true,
      },
      {
        name: "Off",
        before: "どれも押せる。",
        after: "どれも薄くなり、押せなくなった。",
        reads: () => styleOf("6", "opacity"),
        from: "1",
        to: "0.5",
      },
      {
        name: "Large",
        before: "番号の高さは 32px。",
        after: "番号の高さが 44px になった。",
        reads: () => styleOf("5", "height"),
        from: "32px",
        to: "44px",
      },
      {
        name: "Square",
        before: "角は丸い。",
        after: "角が四角になった。",
        reads: async () => Number.parseFloat(await styleOf("5", "border-top-left-radius")),
        from: 24,
        to: 0,
      },
      {
        name: "Wide gap",
        before: "番号の間は 4px。",
        after: "番号の間が 16px に広がった。",
        reads: () =>
          results.evaluate((nav) => getComputedStyle(nav.firstElementChild ?? nav).columnGap),
        from: "4px",
        to: "16px",
      },
      {
        name: "Own icons",
        before: "矢印は、ライブラリのもの。",
        after: "矢印と点が、アプリのものに変わった。",
        reads: () => results.evaluate((nav) => nav.textContent),
        from: "145620",
        to: "«‹1…456…20›»",
      },
      {
        name: "Right to left",
        before: "次への矢印は、右側で右を向く。",
        after: "次への矢印が、左側で左を向いた。",
        reads: () =>
          control(next).evaluate(
            ({ firstElementChild }) =>
              firstElementChild && getComputedStyle(firstElementChild).transform,
          ),
        from: "none",
        to: "matrix(-1, 0, 0, 1, 0, 0)",
      },
      {
        name: "Names in Japanese",
        before: "読み上げる名前は英語。見た目は同じ。",
        after: "読み上げる名前が日本語になった。見た目は同じ。",
        reads: drawn,
        from: "First page Previous page 1 - 4 5 6 - 20 Next page Last page",
        to: "最初のページ 前のページ 1 - 4 5 6 - 20 次のページ 最後のページ",
      },
      {
        name: "Links",
        before: "番号はボタン。見た目は同じ。",
        after: "番号がリンクになった。見た目は同じ。",
        reads: () => results.getByRole("link").count(),
        from: 0,
        to: 5,
      },
    ];
    for (const { name, before, after, reads, from, to, stays } of settings) {
      const image = name.toLowerCase().replaceAll(" ", "-");
      await tell(`${name} を入れる前：${before}`, image, shownParts, button(name));
      await expect.poll(reads).toEqual(from);
      await toggle(name);
      await tell(`${name} を入れた後：${after}`, image, shownParts, button(name));
      await expect.poll(reads).toEqual(to);
      if (stays !== true) await toggle(name);
    }

    await tell(
      "Yellow を入れる前：今のページの 5 は灰色。",
      "yellow",
      control("5"),
      button(yellow),
    );
    const neutral = await styleOf("5", "background-color");
    await toggle(yellow);
    await tell(
      "Yellow を入れた後：5 が黄色になり、文字は黒い。",
      "yellow",
      control("5"),
      button(yellow),
    );
    await expect.poll(() => styleOf("5", "background-color")).not.toBe(neutral);
    const darkText = await styleOf("5", "color");
    await tell(
      "White text を入れる前：黄色の上の文字は黒い。",
      "white-text",
      control("5"),
      button("White text"),
    );
    await toggle("White text");
    await tell(
      "White text を入れた後：黄色の上の文字が白になった。",
      "white-text",
      control("5"),
      button("White text"),
    );
    await expect.poll(() => styleOf("5", "color")).not.toBe(darkText);
    await toggle("White text");
    await toggle(yellow);

    await control("Last page").focus();
    await tell(
      "Enter を押す前：最後への矢印にフォーカスがある。",
      "enter-on-last",
      control("Last page"),
      control("20"),
      heard,
    );
    await page.keyboard.press("Enter");
    await tell(
      "Enter を押した後：矢印が押せなくなり、フォーカスは 20 へ移った。",
      "enter-on-last",
      control("Last page"),
      control("20"),
      heard,
    );
    await section.getByText("Page 20, last arrow: last", { exact: true }).waitFor();
    await expect.poll(focused).toBe("20");
    await control("First page").focus();
    await tell(
      "Enter を押す前：最初への矢印にフォーカスがある。",
      "enter-on-first",
      control("First page"),
      control("1"),
      heard,
    );
    await page.keyboard.press("Enter");
    await tell(
      "Enter を押した後：矢印が押せなくなり、フォーカスは 1 へ移った。",
      "enter-on-first",
      control("First page"),
      control("1"),
      heard,
    );
    await section.getByText("Page 1, last arrow: first", { exact: true }).waitFor();
    await expect.poll(focused).toBe("1");

    const label = (text: string) => results.getByText(text, { exact: true });
    await tell("Narrow を入れる前：番号が並ぶ。", "narrow", shownParts, button("Narrow"));
    expect(await label("Page 1 of 20").count()).toBe(0);
    await toggle("Narrow");
    await tell(
      "Narrow を入れた後：番号の代わりに、Page 1 of 20 と出た。",
      "narrow",
      shownParts,
      button("Narrow"),
    );
    await label("Page 1 of 20").waitFor();
    expect(await drawn()).toBe("First page Previous page Next page Last page");
    await tell(
      "Own label を入れる前：Page 1 of 20 と出ている。",
      "own-label",
      shownParts,
      button("Own label"),
    );
    await toggle("Own label");
    await tell(
      "Own label を入れた後：アプリの書き方の 1 / 20 に変わった。",
      "own-label",
      shownParts,
      button("Own label"),
    );
    await label("1 / 20").waitFor();
    await toggle("Narrow");

    await toggle("One page");
    await tell(
      "Hide one page を入れる前：1 ページだけでも出ている。",
      "hide-a-single-page",
      shownParts,
      button("Hide one page"),
    );
    await expect.poll(drawn).toBe("First page Previous page 1 Next page Last page");
    await toggle("Hide one page");
    await tell(
      "Hide one page を入れた後：全部が消えた。",
      "hide-a-single-page",
      shownParts,
      button("Hide one page"),
    );
    await results.waitFor({ state: "detached" });
  });

  test("a controller moves two readers at once, and composed parts swap their pages for a label", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "pagination", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "pagination");
    const chapters = section.getByRole("navigation", { name: "Chapters", exact: true });
    const steps = section.getByRole("navigation", { name: "Steps", exact: true });

    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };
    const toggle = (name: string) => button(name).click();
    const albums = section.getByRole("navigation", { name: "Albums", exact: true });
    const finish = steps.getByRole("button", { name: "Finish", exact: true });
    const chapter = textOf(section.getByText(/^Chapter \d$/));

    const both = { image: "shared-controller", parts: [chapters, chapter] };
    await settled(page);
    await caption(browser, component, "押す前：番号も下の文も 2 を示す。", both);
    await section.getByText("Chapter 2", { exact: true }).waitFor();
    await chapters.getByRole("button", { name: next, exact: true }).click();
    await settled(page);
    await caption(
      browser,
      component,
      "次への矢印を押した後：両方が 3 になり、矢印は押せない。",
      both,
    );
    await section.getByText("Chapter 3", { exact: true }).waitFor();
    expect(await chapters.getByRole("button", { name: next, exact: true }).isDisabled()).toBe(true);

    await tell("Finish を押す前：Page 1 of 3 と出ている。", "composed-parts", steps, finish);
    await steps.getByText("Page 1 of 3", { exact: true }).waitFor();
    await finish.click();
    await tell(
      "Finish を押した後：Page 3 of 3 になり、Finish が今のページになった。",
      "composed-parts",
      steps,
      finish,
    );
    await steps.getByText("Page 3 of 3", { exact: true }).waitFor();
    await steps.locator('[aria-current="page"]').getByText("Finish", { exact: true }).waitFor();

    await tell(
      "Own icons を入れる前：矢印と点は、ライブラリのもの。",
      "parts-own-icons",
      steps,
      albums,
      button("Own icons"),
    );
    expect(await albums.textContent()).toBe("19101120");
    expect(await albums.locator("b").count()).toBe(5);
    expect(await finish.isDisabled()).toBe(false);
    await toggle("Own icons");
    await tell(
      "Own icons を入れた後：矢印と点が、アプリのものに変わった。",
      "parts-own-icons",
      steps,
      albums,
      button("Own icons"),
    );
    await expect.poll(() => albums.textContent()).toBe("1…91011…20");
    await steps.getByText("«", { exact: true }).waitFor();
    await steps.getByText("…", { exact: true }).waitFor();
    await tell(
      "Own label を入れる前：Page 3 of 3 と出ている。",
      "parts-own-label",
      steps,
      button("Own label"),
    );
    await toggle("Own label");
    await tell(
      "Own label を入れた後：3 / 3 に変わった。",
      "parts-own-label",
      steps,
      button("Own label"),
    );
    await steps.getByText("3 / 3", { exact: true }).waitFor();
    await tell(
      "Off を入れる前：Finish と最初への矢印を押せる。",
      "parts-off",
      steps,
      button("Off"),
    );
    await toggle("Off");
    await tell(
      "Off を入れた後：Finish と最初への矢印が押せなくなった。",
      "parts-off",
      steps,
      button("Off"),
    );
    await expect.poll(() => finish.isDisabled()).toBe(true);
    expect(await steps.getByRole("button", { name: "First page", exact: true }).isDisabled()).toBe(
      true,
    );
  });
});
