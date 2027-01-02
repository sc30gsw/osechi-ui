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

type Point = { readonly x: number; readonly y: number };

function showFinger(section: Locator, at: Point) {
  return section.evaluate((element, { x, y }) => {
    const mark = document.createElement("div");
    mark.dataset["finger"] = "";
    mark.style.cssText = `position:fixed;left:${x - 8}px;top:${y - 8}px;width:16px;height:16px;border-radius:50%;background:rgb(37 99 235 / 0.5);border:2px solid #1d4ed8;box-sizing:border-box;pointer-events:none;z-index:1000`;
    element.append(mark);
  }, at);
}

function touch(
  on: Locator,
  type: "touchstart" | "touchend",
  at: Point,
  heldElsewhere: readonly Point[],
) {
  return on.evaluate(
    (element, sent) => {
      const touchAt = ({ x, y }: Point, identifier: number, target: Element) => ({
        clientX: x,
        clientY: y,
        pageX: x + scrollX,
        pageY: y + scrollY,
        identifier,
        target,
      });
      const pressing = [touchAt(sent.at, sent.heldElsewhere.length, element)];
      const others = sent.heldElsewhere.map((point, index) => touchAt(point, index, document.body));
      const down = sent.type === "touchend" ? [] : pressing;
      const event = new Event(sent.type, { bubbles: true, cancelable: true });
      element.dispatchEvent(
        Object.assign(event, {
          touches: [...others, ...down],
          targetTouches: down,
          changedTouches: pressing,
        }),
      );
    },
    { type, at, heldElsewhere },
  );
}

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

    await caption(browser, name, "押す前：閉じている。対象は、ダイアログを開くと伝える。");
    expect(await dropdown.count()).toBe(0);
    expect(await target.getAttribute("aria-haspopup")).toBe("dialog");
    expect(await target.getAttribute("aria-expanded")).toBe("false");

    await opens();
    await expect
      .poll(() => field.evaluate((element) => element === document.activeElement))
      .toBe(true);
    await caption(browser, name, "押した後：対象の下に開き、中の入力欄にフォーカスが移った。");
    expect(await target.getAttribute("aria-expanded")).toBe("true");
    const under = await boxes();
    expect(under.panel.y).toBeGreaterThan(under.on.y + under.on.height);
    expect(Math.abs(under.panel.x - under.on.x)).toBeLessThan(1.5);

    await field.press("Escape");
    await closes();
    await caption(browser, name, "Escape を押した後：閉じて、フォーカスが対象に戻った。");
    expect(await target.evaluate((element) => element === document.activeElement)).toBe(true);
    expect(await calls.textContent()).toBe("open dismiss close");

    await opens();
    await section.getByRole("heading", { name, exact: true }).click();
    await closes();
    await caption(browser, name, "外を押した後：また閉じた。");
    expect(await calls.textContent()).toBe("open dismiss close open dismiss close");

    await toggle("To the right");
    await toggle("With arrow");
    await opens();
    await caption(
      browser,
      name,
      "To the right と With arrow をオンにした後：右に開き、矢印が対象を指す。",
    );
    const beside = await boxes();
    expect(beside.panel.x).toBeGreaterThan(beside.on.x + beside.on.width);
    expect(await dropdown.locator(".osechi-Popover-arrow").count()).toBe(1);
    await target.click();
    await closes();

    await toggle("With overlay");
    await opens();
    await expect.poll(targetTakesPresses).toBe(false);
    await caption(browser, name, "With overlay をオンにした後：うしろのページが暗くなった。");
    await field.press("Escape");
    await closes();
    await expect.poll(targetTakesPresses).toBe(true);

    await toggle("With overlay");
    await toggle("Keep mounted");
    await opens();
    await field.fill("Osechi");
    await field.press("Escape");
    await closes();
    await caption(browser, name, "Keep mounted をオンにして閉じた後：中の文字が残っている。");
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
    await caption(browser, name, "押す前：アプリが opened を持ち、値は false。");
    await card.getByRole("button", { name: "Delete the project", exact: true }).click();
    await dropdown.waitFor();
    await caption(browser, name, "押した後：アプリが開き、対象の上に出た。");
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
    await caption(browser, name, "切り替える前：対象の 8 ピクセル下にあり、影は中くらい。");
    const near = await isAwayBy();
    const shadow = await styleOf("box-shadow");
    expect(near.down).toBe(8);
    expect(await styleOf("z-index")).toBe("400");
    expect(await card.getByTestId("popover-filter-side").textContent()).toBe("bottom");
    await closes();

    await flip("Moved both ways");
    await flip("Large shadow");
    await opens();
    await caption(
      browser,
      name,
      "Moved both ways と Large shadow をオンにした後：位置がずれ、影が大きくなった。",
    );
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
    await caption(browser, name, "切り替える前：ページの下の端では、対象の上に出る。");
    await closes();
    await flip("Kept on its side");
    expect(await sideAtThePageEnd()).toBe("bottom");
    await caption(browser, name, "Kept on its side をオンにした後：対象の下のまま動かない。");
    await closes();
    await flip("Kept on its side");
    await target.evaluate((element) => element.scrollIntoView({ block: "center" }));

    await flip("Large round arrow");
    await opens();
    await caption(browser, name, "Large round arrow をオンにした後：矢印が大きく丸くなった。");
    expect(await arrowWidth()).toBe(20);
    await closes();
    await flip("Large round arrow");

    await flip("Arrow near the corner");
    await opens();
    await caption(
      browser,
      name,
      "Arrow near the corner をオンにした後：矢印が端から 40 ピクセルの所にある。",
    );
    expect(
      await dropdown
        .locator(".osechi-Popover-arrow")
        .evaluate((element) => (element instanceof HTMLElement ? element.offsetLeft : 0)),
    ).toBe(40);
    await closes();
    await flip("Arrow near the corner");

    await flip("Arrow on the corner");
    await opens();
    await caption(browser, name, "Arrow on the corner をオンにした後：矢印が角の一部になった。");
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
      "Stays on Escape と Stays on a press outside をオンにした後：どちらでも閉じない。",
    );
    expect(await dropdown.isVisible()).toBe(true);
    await closes();
    await flip("Stays on a press outside");
    await flip("Stays on Escape");

    await flip("Without roles");
    await opens();
    await caption(browser, name, "Without roles をオンにした後：ダイアログの役割がなくなった。");
    expect(await dropdown.getAttribute("role")).toBe(null);
    await closes();
    await flip("Without roles");

    await flip("Never opens");
    await target.click();
    await settled(page);
    await caption(browser, name, "Never opens をオンにした後：対象を押しても開かない。");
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
    await caption(browser, name, "切り替える前：折り返した語の、すべての行のまん中の上に出る。");
    expect(await isAboveItsFirstLine()).toBe(false);
    await word.click();
    await dropdown.waitFor({ state: "hidden" });

    await card.getByRole("button", { name: "Beside one line", exact: true }).click();
    await shows();
    await caption(browser, name, "Beside one line をオンにした後：最初の行の上に出る。");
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
    await caption(browser, name, "押す前：新しい機能は、まだページにない。");
    await card.getByRole("button", { name: "Show the new feature", exact: true }).click();
    await dropdown.waitFor();
    await settled(page);
    await caption(browser, name, "押した後：Popover が開いた状態で現れた。");
    const share = card.getByRole("button", { name: "Share", exact: true });
    expect(await share.getAttribute("aria-expanded")).toBe("true");
    expect(await share.evaluate((node) => node.classList.contains("outlined"))).toBe(true);
    await share.click();
    await dropdown.waitFor({ state: "hidden" });
  });

  test("a right click opens the Popover of a file at the pointer, a second one moves it, and the browser's menu comes back while the app asks", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const card = inSection(page, "popover").getByTestId("popover-file");
    const file = card.getByText(/^report\.pdf/);
    const dropdown = card.getByTestId("popover-file-dropdown");
    await file.evaluate((element) => element.scrollIntoView({ block: "center" }));
    const rightClick = async (x: number, y: number) => {
      await file.click({ button: "right", position: { x, y } });
      await dropdown.waitFor();
      await settled(page);
      const [on, panel] = await Promise.all([file.boundingBox(), dropdown.boundingBox()]);
      if (on === null || panel === null) throw new Error("The file or the dropdown has no box.");
      return Math.max(
        Math.abs(panel.x + panel.width / 2 - on.x - x),
        Math.abs(panel.y - on.y - y - 8),
      );
    };

    expect(await file.evaluate((node) => node.classList.contains("outlined"))).toBe(true);
    expect(await rightClick(120, 60)).toBeLessThanOrEqual(1);
    await caption(browser, name, "右クリックした後：押した位置の下に開いた。");
    expect(await rightClick(250, 20)).toBeLessThanOrEqual(1);
    await caption(browser, name, "別の位置を右クリックした後：その位置へ動いた。");
    await dropdown.getByRole("button", { name: "Copy", exact: true }).click();
    await dropdown.waitFor({ state: "hidden" });
    expect(await card.getByTestId("popover-file-choice").textContent()).toBe("copy");

    await card.getByRole("button", { name: "Browser's menu", exact: true }).click();
    const isLeftToTheBrowser = await file.evaluate((element) =>
      element.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
    );
    expect(isLeftToTheBrowser).toBe(true);
    expect(await dropdown.count()).toBe(0);
  });

  test("a finger that rests on a file opens its Popover under itself while another finger is held elsewhere", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["[data-osechi-shared-portal-node]"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "popover");
    const card = section.getByTestId("popover-file");
    const file = card.getByText(/^report\.pdf/);
    const dropdown = card.getByTestId("popover-file-dropdown");
    await file.evaluate((element) => element.scrollIntoView({ block: "center" }));
    const on = await file.boundingBox();
    if (on === null) throw new Error("The file has no box.");
    const held = { x: on.x + on.width + 320, y: on.y + on.height / 2 };
    const pressing = { x: on.x + on.width - 35, y: on.y + on.height / 2 };
    const fingers = section.locator("[data-finger]");
    const still = {
      image: "menu-under-the-finger",
      parts: [fingers.nth(0), fingers.nth(1), dropdown],
    };

    await showFinger(section, held);
    await caption(browser, name, "長押しする前：1 本目の指で、ファイルの外を押さえている。", still);
    await showFinger(section, pressing);
    await touch(file, "touchstart", pressing, [held]);
    await dropdown.waitFor();
    await settled(page);
    await caption(
      browser,
      name,
      "2 本目の指でファイルを長押しした後：2 本目の指の下に開いた。",
      still,
    );
    const panel = await dropdown.boundingBox();
    if (panel === null) throw new Error("The dropdown has no box.");
    expect(Math.abs(panel.x + panel.width / 2 - pressing.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(panel.y - pressing.y - 8)).toBeLessThanOrEqual(1);
    await touch(file, "touchend", pressing, [held]);
    expect(await dropdown.isVisible()).toBe(true);
  });

  test("Escape in a field of a Popover inside a Modal closes the Popover alone, also when the field goes away with it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "popover", name, ["#popover-album-portal"]);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "popover");
    const opener = section.getByRole("button", { name: "Open the album", exact: true });
    const portal = inSection(page, "popover-album-portal");
    const modal = portal.getByRole("dialog", { name: "Album", exact: true });
    const dropdown = portal.getByRole("dialog", { name: "Details of the album", exact: true });
    const field = dropdown.getByRole("textbox", { name: "Album name", exact: true });
    const still = { image: "escape-in-a-modal", parts: [modal, dropdown] };

    await opener.click();
    await modal.getByRole("button", { name: "Details", exact: true }).click();
    await dropdown.getByRole("button", { name: "Edit the name", exact: true }).click();
    await field.focus();
    await settled(page);
    await caption(
      browser,
      name,
      "Escape を押す前：Modal の中で Popover が開き、名前を編集している。",
      still,
    );
    await field.press("Escape");
    await dropdown.waitFor({ state: "hidden" });
    await settled(page);
    await caption(
      browser,
      name,
      "Escape を 1 回押した後：Popover だけが閉じ、Modal は開いたまま。",
      still,
    );
    expect(await modal.isVisible()).toBe(true);
    await page.keyboard.press("Escape");
    await modal.waitFor({ state: "hidden" });
    await settled(page);
    await caption(browser, name, "もう一度 Escape を押した後：Modal も閉じた。");
  });
});
