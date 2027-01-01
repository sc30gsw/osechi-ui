import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { sizeOf } from "#/tests/support/size-of.ts";

const test = base.extend(showsOnly("../src/sections/ToolbarSection.tsx"));

const sectionId = "toolbar";
const component = "Toolbar";

describe("Toolbar in a freshly hydrated page", () => {
  test("the arrows, Home and End move over the toggles of every group, and Tab comes back to the last", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const focused = () => page.evaluate(() => document.activeElement?.textContent);
    const goes = async (key: string, name: string) => {
      await page.keyboard.press(key);
      await expect.poll(focused).toBe(name);
    };

    const at = (name: string) => ({
      image: "arrow-keys",
      parts: [section.getByRole("button", { name, exact: true })],
    });

    await section.getByRole("button", { name: "Undo", exact: true }).focus();
    await caption(browser, component, "前：「Undo」にフォーカスがある。", at("Undo"));
    await goes("ArrowRight", "Bold");
    await goes("ArrowRight", "Left");
    await caption(
      browser,
      component,
      "後：右矢印を 2 回。次のグループの「Left」へ移った。",
      at("Left"),
    );
    await goes("End", "News");
    await goes("ArrowRight", "Undo");
    await caption(
      browser,
      component,
      "後：End で最後へ、もう一度右矢印で最初へ戻った。",
      at("Undo"),
    );
    await goes("ArrowLeft", "News");
    await goes("Home", "Undo");
    await goes("ArrowRight", "Bold");
    await page.keyboard.press("Shift+Tab");
    await expect.poll(focused).toBe("No Undo");
    await goes("Tab", "Bold");
    await caption(
      browser,
      component,
      "後：Tab で外へ出て戻ると、最後にいた「Bold」に入る。",
      at("Bold"),
    );
  });

  test("without loop the keys stop at the end, and a vertical toolbar takes the up and down arrows", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const focused = () => page.evaluate(() => document.activeElement?.textContent);
    const news = section.getByRole("link", { name: "News", exact: true });

    const bar = section.getByRole("toolbar", { name: "Text formatting", exact: true });
    const turned = { image: "in-a-column", parts: [bar] };
    await caption(browser, component, "前：横に並び、最後の次は最初へ戻る。", turned);
    await section.getByRole("button", { name: "No loop", exact: true }).click();
    await section.getByRole("button", { name: "In a column", exact: true }).click();
    await expect.poll(() => bar.getAttribute("aria-orientation")).toBe("vertical");
    await news.focus();
    await page.keyboard.press("ArrowDown");
    expect(await focused()).toBe("News");
    await page.keyboard.press("ArrowUp");
    await expect.poll(focused).toBe("Help");
    await caption(
      browser,
      component,
      "後：縦に並び、最後で止まる。上矢印で 1 つ前へ移った。",
      turned,
    );
  });

  test("a single group holds one item or none, and a multiple group any number", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const alignment = section.getByRole("status", { name: "Alignment held", exact: true });
    const marks = section.getByRole("status", { name: "Marks held", exact: true });

    expect(await button("Left").getAttribute("aria-pressed")).toBe("true");
    const held = {
      image: "pick-and-mark",
      parts: [button("Left"), button("Right"), button("Underline"), button("Strike")],
    };
    await caption(browser, component, "前：配置は「Left」、印は 1 つもない。", held);
    await button("Right").click();
    await expect.poll(() => alignment.textContent()).toBe("right");
    expect(await button("Left").getAttribute("aria-pressed")).toBe("false");
    await button("Strike").click();
    await button("Underline").click();
    await expect.poll(() => marks.textContent()).toBe("strike, underline");
    await caption(browser, component, "後：配置は「Right」だけ、印は押した順に 2 つ。", held);
    await button("Right").click();
    await expect.poll(() => alignment.textContent()).toBe("none");
    await caption(
      browser,
      component,
      "後：「Right」をもう一度押すと、どれも選ばれていない。",
      held,
    );
  });

  test("a disabled toggle and a disabled group take no press and no key", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, sectionId);
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const alignment = section.getByRole("status", { name: "Alignment held", exact: true });
    const focused = () => page.evaluate(() => document.activeElement?.textContent);

    const locked = { image: "disabled", parts: [button("Undo"), button("Center")] };
    await caption(browser, component, "前：どのボタンも押せる。", locked);
    await button("No Undo").click();
    await button("Lock alignment").click();
    await expect.poll(() => button("Center").isDisabled()).toBe(true);
    expect(await button("Undo").isDisabled()).toBe(true);
    await button("Center").click({ force: true });
    expect(await alignment.textContent()).toBe("left");
    await button("Bold").focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(focused).toBe("Underline");
    await caption(browser, component, "後：配置のグループは押せず、右矢印も飛び越える。", locked);
  });

  test("a smaller toolbar with no border keeps its own value, and its disabled item takes no press", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const zoom = section.getByRole("toolbar", { name: "Zoom", exact: true });
    const item = (name: string) => zoom.getByRole("button", { name, exact: true });
    const pressed = async () =>
      Promise.all(["50%", "100%", "800%"].map((name) => item(name).getAttribute("aria-pressed")));

    expect((await sizeOf(item("50%"))).height).toBe(32);
    const look = await zoom.evaluate((root) => {
      const { borderTopLeftRadius, borderTopWidth } = getComputedStyle(root);
      return { borderTopLeftRadius, borderTopWidth };
    });
    expect(look).toEqual({ borderTopLeftRadius: "6px", borderTopWidth: "0px" });
    expect(await pressed()).toEqual(["false", "true", "false"]);
    const zoomed = { image: "small-and-plain", parts: [zoom] };
    await caption(
      browser,
      component,
      "前：下の小さいバーは枠線なしで、「100%」が選ばれている。",
      zoomed,
    );
    await item("50%").click();
    await item("800%").click({ force: true });
    await expect.poll(pressed).toEqual(["true", "false", "false"]);
    await caption(
      browser,
      component,
      "後：「50%」に変わった。押せない「800%」は変わらない。",
      zoomed,
    );
  });

  test("the light variant tints the toggles that are on", async ({ browser, hydrated }) => {
    await focusOn(browser, sectionId, component);
    const section = inSection(playwrightPage(hydrated), sectionId);
    const left = section.getByRole("button", { name: "Left", exact: true });
    const background = () => left.evaluate((root) => getComputedStyle(root).backgroundColor);
    const filled = await background();

    const tinted = { image: "light", parts: [left] };
    await caption(browser, component, "前：選ばれた「Left」は濃い青。", tinted);
    await section.getByRole("button", { name: "Tinted", exact: true }).click();
    await expect.poll(background).not.toBe(filled);
    await caption(browser, component, "後：variant は light。「Left」は薄い青になった。", tinted);
  });
});
