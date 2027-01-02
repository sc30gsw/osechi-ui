import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SpoilerSection.tsx"));

const component = "Spoiler";
const labels = { show: "Show the whole recipe", hide: "Show less" } as const;

describe("Spoiler in a freshly hydrated page", () => {
  test("a press shows the rest of the recipe and another hides it, by the mouse and by the keyboard, and each setting changes what shows", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "spoiler", component);
    const page = playwrightPage(hydrated);
    const section = inSection(page, "spoiler");
    const recipe = section.getByTestId("spoiler-recipe");
    const content = recipe.locator(".osechi-Spoiler-content");
    const control = recipe.getByRole("button");
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const flip = (name: string) => button(name).click();
    const shown = () => content.evaluate((element) => (element as HTMLElement).offsetHeight);
    const whole = () => content.evaluate((element) => element.scrollHeight);

    const pressed = { image: "press-the-control", parts: [recipe] };
    await caption(browser, component, "押す前：レシピは 1 行だけ見えている。", pressed);
    expect(await shown()).toBe(24);
    expect(await control.getAttribute("aria-expanded")).toBe("false");
    await button(labels.show).click();
    await expect.poll(shown).toBe(await whole());
    await caption(
      browser,
      component,
      "押した後：レシピがすべて見え、ボタンの文字が変わった。",
      pressed,
    );
    expect(await button(labels.hide).getAttribute("aria-expanded")).toBe("true");

    const keyed = { image: "press-enter", parts: [recipe] };
    await control.focus();
    await caption(browser, component, "Enter キーを押す前：レシピはすべて見えている。", keyed);
    await page.keyboard.press("Enter");
    await expect.poll(shown).toBe(24);
    await caption(browser, component, "Enter キーを押した後：1 行に戻った。", keyed);
    expect(await button(labels.show).count()).toBe(1);

    const cut = { image: "max-height", parts: [recipe, button("Show two lines")] };
    await caption(browser, component, "maxHeight を変える前：1 行だけ見えている。", cut);
    await flip("Show two lines");
    await expect.poll(shown).toBe(50);
    await caption(
      browser,
      component,
      "maxHeight を変えた後：2 行見え、3 行目はぼけて切れている。",
      cut,
    );
    await flip("Show two lines");
    await expect.poll(shown).toBe(24);

    const fits = { image: "short-content", parts: [recipe, button("Short recipe")] };
    await caption(browser, component, "短くする前：続きがあり、ボタンが出ている。", fits);
    await flip("Short recipe");
    await expect.poll(() => control.count()).toBe(0);
    await caption(browser, component, "短くした後：すべて収まり、ボタンが消えた。", fits);
    await flip("Short recipe");
    await expect.poll(() => control.count()).toBe(1);

    const refused = { image: "app-refuses", parts: [recipe, button("Refuse")] };
    await flip("Refuse");
    await caption(browser, component, "アプリが断る設定で、押す前：1 行だけ見えている。", refused);
    await button(labels.show).click();
    expect(await control.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, component, "押した後：アプリが断ったので、1 行のまま。", refused);
    expect(await shown()).toBe(24);
    await flip("Refuse");

    const once = { image: "no-hide-label", parts: [recipe, button("No label once open")] };
    await flip("No label once open");
    await caption(browser, component, "hideLabel が null の設定で、押す前：ボタンがある。", once);
    await button(labels.show).click();
    await expect.poll(() => control.count()).toBe(0);
    await expect.poll(shown).toBe(await whole());
    await caption(browser, component, "押した後：すべて見え、ボタンは消えた。", once);

    const notes = section.getByTestId("spoiler-terms");
    const more = notes.getByRole("button", { name: "More notes on tea", exact: true });
    const less = notes.getByRole("button", { name: "Less of the notes on tea", exact: true });
    const first = {
      image: "expanded-at-first",
      parts: [notes, button("Go to the control of the notes")],
    };
    await caption(browser, component, "defaultExpanded の部品は、初めから開いている。", first);
    await flip("Go to the control of the notes");
    expect(await less.evaluate((element) => element === document.activeElement)).toBe(true);
    await page.keyboard.press("Enter");
    await expect.poll(() => more.count()).toBe(1);
    await caption(
      browser,
      component,
      "下のボタンで Less に移り、Enter キーで閉じた後：動きなしで 1 行になった。",
      first,
    );
  });
});
