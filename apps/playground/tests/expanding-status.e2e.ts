import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { CaseStill } from "#/tests/support/case-still.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const component = "ExpandingStatus";
const test = base.extend(showsOnly("../src/sections/ExpandingStatusSection.tsx"));

describe("ExpandingStatus in a freshly hydrated page", () => {
  test("a press grows the status into a card whose controls work, a press of the card, one outside and Escape make it small again, and each setting changes it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "expanding-status", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "expanding-status");
    const call = section.getByRole("button", { name: "Call 2:14", exact: true });
    const surface = section.locator(".osechi-ExpandingStatus-surface").first();
    const mute = section.getByRole("button", { name: "Mute", exact: true });
    const unmute = section.getByRole("button", { name: "Unmute", exact: true });
    const words = section.getByText("A question about the delivery of Monday", { exact: true });
    const count = section.getByText(/The call is/);
    const heading = section.getByRole("heading", { name: component, exact: true });
    const isOpen = () => call.getAttribute("aria-expanded");
    const styleOf = (property: string) =>
      surface.evaluate(
        (element, name) => getComputedStyle(element).getPropertyValue(name),
        property,
      );
    const topOf = (target: typeof count) =>
      target.evaluate((element) => element.getBoundingClientRect().top);
    const tell = async (text: string, image: string, ...parts: CaseStill["parts"]) => {
      await settled(page);
      await caption(browser, component, text, { image, parts });
    };
    const opens = async () => {
      await call.press("Enter");
      await expect.poll(isOpen).toBe("true");
      await settled(page);
    };
    const setting = async (
      name: string,
      { off, on, read }: { off: string; on: string; read: () => Promise<unknown> },
    ) => {
      await settled(page);
      const before = await read();
      const image = name.toLowerCase().replaceAll(" ", "-");
      const button = section.getByRole("button", { name, exact: true });
      await tell(`${name} を入れる前：${off}`, image, surface, button);
      await button.click();
      await expect.poll(read).not.toEqual(before);
      await tell(`${name} を入れた後：${on}`, image, surface, button);
      return async () => {
        await button.click();
        await expect.poll(read).toEqual(before);
      };
    };

    const below = await topOf(count);
    await tell("押す前：通話が小さく表示されている。", "press-to-grow", surface, count);
    await call.click();
    await mute.waitFor();
    await tell("押した後：その場で大きくなり、下の文は動かない。", "press-to-grow", surface, count);
    expect(await topOf(count)).toBe(below);

    await tell("Mute を押す前：カードは開いている。", "press-a-control", surface, count);
    await mute.click();
    await unmute.waitFor();
    expect(await isOpen()).toBe("true");
    await tell(
      "Mute を押した後：ボタンが働き、カードは開いたまま。",
      "press-a-control",
      surface,
      count,
    );

    await tell("カードの文を押す前：開いている。", "press-the-card", surface);
    await words.click();
    await expect.poll(isOpen).toBe("false");
    await tell("カードの文を押した後：小さく戻った。", "press-the-card", surface);

    await opens();
    await tell("外を押す前：開いている。", "press-outside", surface, heading);
    await heading.click();
    await expect.poll(isOpen).toBe("false");
    await tell("外を押した後：小さく戻った。", "press-outside", surface, heading);

    await opens();
    await page.keyboard.press("Tab");
    await tell("Escape を押す前：カードの中のボタンに焦点がある。", "press-escape", surface);
    await page.keyboard.press("Escape");
    await expect.poll(isOpen).toBe("false");
    expect(await call.evaluate((element) => element === document.activeElement)).toBe(true);
    await tell("Escape を押した後：小さく戻り、焦点も元へ戻った。", "press-escape", surface);

    const notGreen = await setting("Green", {
      off: "背景は、画面に重なる面の色。",
      on: "背景が緑になり、文字は読める色になった。",
      read: () => styleOf("background-color"),
    });
    const notWhite = await setting("White text", {
      off: "文字は、緑の上で読める色。",
      on: "文字がテーマの白になった。",
      read: () => styleOf("color"),
    });
    await notWhite();
    await notGreen();
    const notLarge = await setting("Large", {
      off: "閉じた高さは小さめ。",
      on: "閉じた高さと文字が大きくなった。",
      read: () => styleOf("height"),
    });
    await notLarge();
    const notSlow = await setting("Slow", {
      off: "大きくなる動きは 250 ミリ秒。",
      on: "動きが 1200 ミリ秒になった。止まった姿は同じ。",
      read: () => styleOf("transition-duration"),
    });
    await notSlow();
    const stay = section.getByRole("button", { name: "Keep on outside press", exact: true });
    await stay.click();
    await opens();
    const notSquare = await setting("Square", {
      off: "カードの角は丸い。",
      on: "カードの角が四角になった。",
      read: () => styleOf("border-top-left-radius"),
    });
    await notSquare();
    await call.press("Enter");
    await expect.poll(isOpen).toBe("false");
    await stay.click();

    const keeps = async (name: string, act: () => Promise<void>, text: string, image: string) => {
      const button = section.getByRole("button", { name, exact: true });
      await button.click();
      await opens();
      await tell(`${text}前：開いている。`, image, surface, button);
      await act();
      expect(await isOpen()).toBe("true");
      await tell(`${text}後：開いたまま。`, image, surface, button);
      await call.press("Enter");
      await expect.poll(isOpen).toBe("false");
      await button.click();
    };
    await keeps(
      "Keep on outside press",
      () => heading.click(),
      "closeOnClickOutside を切って外を押す",
      "keep-on-outside-press",
    );
    await keeps(
      "Keep on Escape",
      () => page.keyboard.press("Escape"),
      "closeOnEscape を切って Escape を押す",
      "keep-on-escape",
    );
  });

  test("a status at an edge of the screen stays there and grows away from it", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "expanding-status", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "expanding-status");
    const upload = section.getByRole("button", { name: /3 of 8 photos/ });
    const surface = section.locator(".osechi-ExpandingStatus-surface").last();
    const move = section.getByRole("button", { name: /^Move the upload/ });
    const small = section.getByRole("button", { name: "Make it small", exact: true });
    const gap = (edge: "top" | "bottom") =>
      surface.evaluate((element, at) => {
        const box = element.getBoundingClientRect();
        return Math.round(
          at === "top" ? box.top : document.documentElement.clientHeight - box.bottom,
        );
      }, edge);
    for (const [edge, name] of [
      ["top", "上"],
      ["bottom", "下"],
    ] as const) {
      await move.click();
      await section
        .getByRole("button", { name: `Move the upload: ${edge}`, exact: true })
        .waitFor();
      await settled(page);
      const before = await gap(edge);
      const image = `edge-${edge}`;
      await caption(browser, component, `押す前：画面の${name}端に小さく出ている。`, {
        image,
        parts: [surface],
      });
      await upload.click();
      await small.waitFor();
      await settled(page);
      expect(await gap(edge)).toBe(before);
      await caption(browser, component, `押した後：${name}端から離れずに大きくなった。`, {
        image,
        parts: [surface],
      });
      await small.click();
      await expect.poll(() => upload.getAttribute("aria-expanded")).toBe("false");
      await settled(page);
    }
  });
});
