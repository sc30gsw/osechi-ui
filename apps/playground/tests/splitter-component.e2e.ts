import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SplitterComponentSection.tsx"));

const component = "Splitter";
const sectionId = "splitter-component";
const clientScript = "**/assets/**/*.js";

type Page = ReturnType<typeof playwrightPage>;

function partsOf(page: Page) {
  const section = inSection(page, sectionId);
  const splitter = section.locator(".osechi-Splitter-root").first();
  const kept = section.locator(".osechi-Splitter-root").nth(1);
  const button = (name: string) => section.getByRole("button", { name, exact: true });
  return {
    section,
    splitter,
    kept,
    panes: splitter.locator(".osechi-Splitter-pane"),
    lines: splitter.locator(".osechi-Splitter-handle"),
    button,
    press: (name: string) => button(name).evaluate((element) => (element as HTMLElement).click()),
  };
}

async function valuesOf(lines: ReturnType<typeof partsOf>["lines"]) {
  return lines.evaluateAll((all) => all.map((line) => Number(line.ariaValueNow)));
}

describe("Splitter in the playground", () => {
  test("its lines resize the panes by a drag, by the keys and from code, and each setting changes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { section, splitter, kept, panes, lines, button, press } = partsOf(page);
    const [line, otherLine] = [lines.first(), lines.nth(1)];
    const thumbOf = (handle: typeof line) => handle.locator(".osechi-Splitter-thumb");
    const [thumb, otherThumb] = [thumbOf(line), thumbOf(otherLine)];
    const sizes = async () => (await valuesOf(lines)).map(Math.round);
    const styleOf = (target: typeof line, property: string) =>
      target.evaluate(
        (element, name) => getComputedStyle(element).getPropertyValue(name),
        property,
      );
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };
    const startAgain = async () => {
      await line.dblclick();
      await expect.poll(sizes).toEqual([30, 40]);
    };
    const setting = async (
      name: string,
      { off, on, read }: { off: string; on: string; read: () => Promise<unknown> },
      ...parts: CaseStill["parts"]
    ) => {
      await settled(page);
      const before = await read();
      const image = name.toLowerCase().replaceAll(" ", "-");
      await tell(`${name} を入れる前：${off}`, image, ...parts);
      await press(name);
      await expect.poll(read).not.toEqual(before);
      await tell(`${name} を入れた後：${on}`, image, ...parts);
      await press(name);
      await expect.poll(read).toEqual(before);
    };

    expect(await sizes()).toEqual([30, 40]);
    await tell("線を引く前：Files は 30%。", "drag-a-line", thumb);
    const from = await line.boundingBox();
    if (from === null) throw new Error("the line is not on the page");
    const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y, { steps: 6 });
    await expect.poll(() => section.locator("output").textContent()).toBe("Dragging line 1");
    expect(await thumb.getAttribute("data-active")).toBe("");
    await tell("引いている間：Files が広がり、線とつまみが濃くなった。", "drag-a-line", thumb);
    await page.mouse.up();
    await expect.poll(() => section.locator("output").textContent()).toBe("Line 1 let go");
    expect((await sizes())[0]).toBeGreaterThan(30);
    await tell("放した後：Files は広いまま。", "drag-a-line", thumb);

    await tell("ダブルクリックする前：Files は広い。", "double-click", thumb);
    await startAgain();
    await tell("ダブルクリックした後：初めの 30% に戻った。", "double-click", thumb);

    await line.focus();
    await tell("Shift と右矢印を押す前：Files は 30%。", "arrow-keys", thumb);
    await page.keyboard.press("Shift+ArrowRight");
    await expect.poll(sizes).toEqual([40, 30]);
    await tell("Shift と右矢印を押した後：Files は 40%。", "arrow-keys", thumb);
    await startAgain();

    await setting(
      "Files in pixels",
      {
        off: "Files は全体の 30%。",
        on: "Files は 240px で、残りをほかの 2 つが分け合う。",
        read: async () => Math.round((await panes.first().boundingBox())?.width ?? 0),
      },
      panes.first(),
    );
    await setting(
      "Stacked panes",
      {
        off: "3 つの pane が横に並ぶ。",
        on: "3 つの pane が縦に並び、線も横向きになった。",
        read: () => styleOf(splitter, "flex-direction"),
      },
      splitter,
    );

    await tell(
      "Hide files を押す前：Files が見える。",
      "collapse",
      panes.first(),
      button("Hide files"),
    );
    await press("Hide files");
    await expect.poll(() => styleOf(panes.first(), "width")).toBe("0px");
    await tell("Hide files を押した後：Files が閉じた。", "collapse", line, button("Show files"));
    await line.focus();
    await page.keyboard.press("Enter");
    await expect.poll(sizes).toEqual([30, 40]);
    await tell(
      "線の上で Enter を押した後：Files が開いた。",
      "collapse",
      panes.first(),
      button("Hide files"),
    );

    const keptLines = kept.locator(".osechi-Splitter-handle");
    const keptSizes = async () => (await valuesOf(keptLines)).map(Math.round);
    await tell(
      "アプリが大きさを変える前：30、30、40。",
      "controlled",
      kept,
      button("20 / 60 / 20"),
    );
    await press("20 / 60 / 20");
    await expect.poll(keptSizes).toEqual([20, 60]);
    await tell(
      "アプリが大きさを変えた後：20、60、20。",
      "controlled",
      kept,
      button("20 / 60 / 20"),
    );

    for (const [name, text, after] of [
      [
        "From the nearest",
        "隣の Editor が 20% になると、次は Preview から取る。60、20、20。",
        [60, 20],
      ],
      ["From all", "Editor と Preview から、同じだけ取る。60、25、15。", [60, 25]],
    ] as const) {
      const image = name.toLowerCase().replaceAll(" ", "-");
      await press(name);
      await tell(`${name} で広げる前：30、40、30。`, image, splitter);
      await line.focus();
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await tell(`${name} で広げた後：${text}`, image, splitter);
      expect(await sizes()).toEqual(after);
      await press(name);
      await press("First sizes");
      await expect.poll(sizes).toEqual([30, 40]);
    }

    await setting(
      "Thick line",
      {
        off: "線の太さは 1px。",
        on: "線の太さが 8px になった。",
        read: () => styleOf(line, "width"),
      },
      line,
      otherLine,
    );
    await setting(
      "No thumb",
      {
        off: "線につまみがある。",
        on: "つまみが消え、線だけになった。",
        read: () => lines.locator(".osechi-Splitter-thumb").count(),
      },
      line,
      otherLine,
    );
    await setting(
      "First line fixed",
      {
        off: "どちらの線にもつまみがある。",
        on: "1 本目の線だけ、つまみが消え、動かなくなった。",
        read: () => line.getAttribute("aria-disabled"),
      },
      line,
      otherLine,
    );
    await setting(
      "Red line",
      {
        off: "線は薄い灰色、つまみは濃い灰色。",
        on: "線とつまみが赤になった。",
        read: () => styleOf(line, "background-color"),
      },
      thumb,
      otherThumb,
    );
    await setting(
      "Own icon",
      {
        off: "つまみは小さな棒。",
        on: "浮き出たつまみに変わり、中にアプリの渡した文字が入った。",
        read: () => thumb.textContent(),
      },
      thumb,
    );
    await setting(
      "Dots",
      {
        off: "つまみは小さな棒。",
        on: "6 つの点がある、浮き出たつまみになった。",
        read: () => styleOf(thumb, "width"),
      },
      thumb,
      otherThumb,
    );
  });

  test("the server draws the panes at their sizes, and hydration keeps them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const { splitter, kept, panes, lines, press } = partsOf(page);
    const drawn = { image: "load-the-page-again", parts: [splitter] };
    const widths = () =>
      panes.evaluateAll((all) => all.map((pane) => Math.round(pane.getBoundingClientRect().width)));
    await caption(browser, component, "読み込み直す前：30%、40%、30%。", drawn);
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(clientScript, async (route) => {
      await released;
      await route.continue();
    });
    await page.reload({ waitUntil: "commit" });
    await panes.nth(2).waitFor();
    const isHydrated = () =>
      page.evaluate((mark) => document.documentElement.hasAttribute(mark), hydratedMark);

    expect(await isHydrated()).toBe(false);
    expect((await valuesOf(lines)).map(Math.round)).toEqual([30, 40]);
    const drawnWidths = await widths();
    await panes.evaluateAll((all) => {
      for (const [index, pane] of all.entries()) pane.setAttribute("data-drawn", `${index}`);
    });
    release();
    await expect.poll(isHydrated).toBe(true);
    expect(await widths()).toEqual(drawnWidths);
    expect(
      await panes.evaluateAll((all) => all.map((pane) => pane.getAttribute("data-drawn"))),
    ).toEqual(["0", "1", "2"]);
    await page.unroute(clientScript);
    await press("20 / 60 / 20");
    await expect
      .poll(() => kept.locator(".osechi-Splitter-pane").allTextContents())
      .toEqual(["Inbox 20%", "Message 60%", "Notes 20%"]);
    await focusOn(browser, sectionId, component);
    await caption(
      browser,
      component,
      "読み込み直した後：サーバーが描いた大きさのまま、動かずに使えるようになった。",
      drawn,
    );
  });
});
