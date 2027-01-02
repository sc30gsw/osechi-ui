import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  type HeadlessLook,
  headlessLooks,
  headlessPanelId,
  headlessSectionId,
  headlessTabs,
} from "#/src/sections/headless-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/HeadlessSection.tsx"));

const about = "HeadlessOsechiProvider";

describe("the parts of the library without its look in the playground", () => {
  test("a provider without the look leaves the behaviour, and the theme of an app gives another look", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, headlessSectionId, about);
    const section = inSection(playwrightPage(hydrated), headlessSectionId);
    const panel = section.getByTestId(headlessPanelId);
    const still = { image: "headless-looks", parts: [panel] };
    const press = (look: HeadlessLook) =>
      section.getByRole("button", { name: headlessLooks[look], exact: true }).click();
    const save = panel.getByRole("button", { name: "Save", exact: true });
    const background = () => save.evaluate((node) => getComputedStyle(node).backgroundColor);
    const classes = () =>
      panel.evaluate(
        (root) =>
          [...root.querySelectorAll("*")].filter(({ classList }) => classList.length > 0).length,
      );

    expect(await classes()).toBeGreaterThan(0);
    await caption(browser, about, "使う前：ライブラリーの見た目が付く。", still);
    await press("none");
    await expect.poll(classes).toBe(0);
    await caption(browser, about, "使った後：見た目が消える。部品と文字は残る。", still);

    const acts = { image: "headless-behaviour", parts: [panel] };
    await expect
      .poll(() => panel.getByText(headlessTabs.opened.panel, { exact: true }).isVisible())
      .toBe(true);
    await caption(browser, about, "押す前：1 つ目のタブが開いている。見た目はない。", acts);
    await panel.getByRole("tab", { name: headlessTabs.other.name, exact: true }).click();
    await expect
      .poll(() => panel.getByText(headlessTabs.other.panel, { exact: true }).isVisible())
      .toBe(true);
    await expect
      .poll(() => panel.getByText(headlessTabs.opened.panel, { exact: true }).isVisible())
      .toBe(false);
    await caption(browser, about, "押した後：2 つ目のタブが開く。動きは変わらない。", acts);

    const own = { image: "headless-own-look", parts: [panel] };
    await caption(browser, about, "theme なし：見た目がない。", own);
    await press("own");
    await expect.poll(background).toBe("rgb(46, 139, 87)");
    await caption(browser, about, "theme あり：アプリが決めた緑の見た目だけが付く。", own);
  });
});
