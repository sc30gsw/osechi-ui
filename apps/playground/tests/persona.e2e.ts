import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { portraitOfAda } from "#/src/sections/avatar-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/PersonaSection.tsx"));

const seenIn = (root: Element) => {
  const badge = root.querySelector<HTMLElement>("[data-status]");
  const line = root.querySelector('[data-level="1"]')?.getBoundingClientRect();
  const wrapper = root.querySelector("[data-persona-avatar]");
  const avatar = wrapper?.firstElementChild?.getBoundingClientRect();
  const placeOfTheText = () => {
    if (line === undefined || avatar === undefined) return "alone";
    if (line.left >= avatar.right) return "after";
    return line.right <= avatar.left ? "before" : "below";
  };
  return {
    status: badge?.dataset["status"] ?? null,
    variant: badge?.dataset["variant"] ?? null,
    words: badge?.nextElementSibling?.textContent ?? null,
    onTheAvatar: badge !== null && wrapper?.contains(badge) === true,
    text: placeOfTheText(),
    width: Math.round(avatar?.width ?? 0),
    picture: root.querySelector("img")?.getAttribute("src") ?? null,
  };
};

const component = "Persona";

const partsOf = (persona: Locator) => ({
  persona,
  avatar: persona.locator("[data-persona-avatar] > *").first(),
  badge: persona.locator("[data-status]"),
  name: persona.locator('[data-level="1"]'),
});

describe("Persona in a freshly hydrated page", () => {
  test("each prop changes the avatar, the badge, its words and the place of the text", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "persona", component);
    const section = inSection(playwrightPage(hydrated), "persona");
    const { persona, avatar, badge, name } = partsOf(section.getByTestId("persona-live"));
    const button = (label: string) => section.getByRole("button", { name: label, exact: true });
    const toggle = (label: string) => button(label).click();
    const seen = () => persona.evaluate(seenIn);

    const picture = { image: "picture", parts: [avatar, button("Picture")] };
    await caption(browser, component, "前：頭文字の丸、緑のバッジ、名前と肩書きが並ぶ。", picture);
    expect(await seen()).toEqual({
      status: "available",
      variant: "filled",
      words: "Available",
      onTheAvatar: true,
      text: "after",
      width: 40,
      picture: null,
    });
    await toggle("Picture");
    await expect.poll(async () => (await seen()).picture).toBe(portraitOfAda);
    await caption(browser, component, "後：「Picture」で、丸の中が写真になった。", picture);
    await toggle("Picture");

    const status = { image: "status", parts: [badge] };
    await caption(browser, component, "前：状態は「連絡できる」。バッジは緑。", status);
    await toggle("Busy");
    expect(await seen()).toMatchObject({ status: "busy", words: "Busy" });
    await caption(browser, component, "後：「Busy」で、バッジが赤になった。", status);
    await toggle("Travelling");
    expect(await seen()).toMatchObject({ variant: "outline", words: "Busy, out of office" });
    await caption(browser, component, "後：「Travelling」で、赤い輪と矢印になった。", status);
    await toggle("Travelling");
    await toggle("Busy");

    await toggle("Own words");
    expect((await seen()).words).toBe("Free to talk");
    await toggle("Own words");

    const place = { image: "text-place", parts: [avatar, name] };
    await caption(browser, component, "前：文字は丸の右。", place);
    await toggle("Text before");
    expect((await seen()).text).toBe("before");
    await caption(browser, component, "後：「Text before」で、文字が丸の左へ移った。", place);
    await toggle("Text before");
    await toggle("Text below");
    expect((await seen()).text).toBe("below");
    await caption(browser, component, "後：「Text below」で、文字が丸の下へ移った。", place);
    await toggle("Text below");

    const corners = { image: "corners", parts: [avatar, badge] };
    await caption(browser, component, "前：丸い形。バッジは丸の縁に乗る。", corners);
    await toggle("Square corners");
    await caption(
      browser,
      component,
      "後：「Square corners」で四角くなり、バッジが角へ動いた。",
      corners,
    );
    await toggle("Square corners");

    const size = { image: "size", parts: [avatar, badge, name] };
    await caption(browser, component, "前：丸は 40px。", size);
    await toggle("Large persona");
    expect((await seen()).width).toBe(56);
    await caption(
      browser,
      component,
      "後：「Large persona」で丸が 56px になり、全部が大きくなった。",
      size,
    );
    await toggle("Large persona");

    const alone = { image: "badge-alone", parts: [avatar, badge, name] };
    await caption(browser, component, "前：バッジは丸の上に乗る。", alone);
    await toggle("Badge alone");
    expect(await seen()).toMatchObject({ onTheAvatar: false, text: "alone", words: "Available" });
    await caption(
      browser,
      component,
      "後：「Badge alone」で丸が消え、バッジが名前の前に来た。",
      alone,
    );
    await toggle("Badge alone");
    expect(await seen()).toMatchObject({ onTheAvatar: true, text: "after" });
  });

  test("the parts go to their places from any order, and stay there as one comes and goes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "persona", component);
    const section = inSection(playwrightPage(hydrated), "persona");
    const { persona, avatar, badge } = partsOf(section.getByTestId("persona-parts"));
    const toggle = () =>
      section.getByRole("button", { name: "No badge part", exact: true }).click();
    const seen = () => persona.evaluate(seenIn);
    const part = { image: "badge-part", parts: [avatar, badge] };
    await caption(browser, component, "前：先に書いたバッジが、後に書いた丸の上に乗る。", part);
    expect(await seen()).toMatchObject({ status: "away", onTheAvatar: true, text: "after" });
    await toggle();
    expect(await seen()).toMatchObject({ status: null, text: "after" });
    await caption(browser, component, "後：「No badge part」で、バッジだけが消えた。", part);
    await toggle();
    expect(await seen()).toMatchObject({ status: "away", onTheAvatar: true });
    await caption(browser, component, "後：もう一度押すと、バッジが丸の上に戻った。", part);
  });

  test("a persona that is a link has one name and one focus ring", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "persona", component);
    const section = inSection(playwrightPage(hydrated), "persona");
    const link = section.getByRole("link", { name: "Mina Sato Opens her page Busy", exact: true });
    const ring = { image: "focus-ring", parts: [link] };
    await caption(browser, component, "前：リンクの人物。枠はない。", ring);
    await browser.evaluate((id) => {
      const root = document.getElementById(id);
      if (root === null) throw new Error("The page holds no section.");
      root.tabIndex = -1;
      root.focus();
      return null;
    }, "persona");
    await hydrated.keyboard.press("Tab");
    expect(
      await link.evaluate((root) => [
        root === document.activeElement,
        getComputedStyle(root).outlineStyle,
      ]),
    ).toEqual([true, "solid"]);
    await caption(browser, component, "後：Tab を押すと、人物の全体に青い輪が付いた。", ring);
  });
});
