import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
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

describe("Persona in a freshly hydrated page", () => {
  test("each prop changes the avatar, the badge, its words and the place of the text", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "persona", "Persona");
    const section = inSection(playwrightPage(hydrated), "persona");
    const persona = section.getByTestId("persona-live");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const seen = () => persona.evaluate(seenIn);

    await caption(
      browser,
      "Persona",
      "Picture: before (off). Initials, a green badge, and the text after them.",
    );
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
    await caption(browser, "Persona", "Picture: after (on). Ada's picture is shown.");
    expect((await seen()).picture).toBe(portraitOfAda);

    await toggle("Busy");
    await caption(browser, "Persona", "Busy: after (on). The badge is red.");
    expect(await seen()).toMatchObject({ status: "busy", words: "Busy" });
    await toggle("Travelling");
    await caption(browser, "Persona", "Travelling: after (on). The badge is a ring with an arrow.");
    expect(await seen()).toMatchObject({ variant: "outline", words: "Busy, out of office" });
    await toggle("Travelling");
    await toggle("Busy");

    await toggle("Own words");
    await caption(browser, "Persona", "Own words: after (on). A screen reader says Free to talk.");
    expect((await seen()).words).toBe("Free to talk");
    await toggle("Own words");

    await toggle("Text before");
    await caption(browser, "Persona", "Text before: after (on). The text is on the other side.");
    expect((await seen()).text).toBe("before");
    await toggle("Text before");
    await toggle("Text below");
    await caption(browser, "Persona", "Text below: after (on). The text is under the avatar.");
    expect((await seen()).text).toBe("below");
    await toggle("Text below");

    await toggle("Square corners");
    await caption(
      browser,
      "Persona",
      "Square corners: after (on). The badge moves out to the corner.",
    );
    await toggle("Large persona");
    await caption(
      browser,
      "Persona",
      "Large persona: after (on). The avatar is 56 pixels, and the rest grows with it.",
    );
    expect((await seen()).width).toBe(56);

    await toggle("Badge alone");
    await caption(browser, "Persona", "Badge alone: after (on). There is no avatar.");
    expect(await seen()).toMatchObject({ onTheAvatar: false, text: "alone", words: "Available" });
    await toggle("Badge alone");
    expect(await seen()).toMatchObject({ onTheAvatar: true, picture: portraitOfAda });
  });

  test("the parts go to their places from any order, and stay there as one comes and goes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "persona", "Persona");
    const section = inSection(playwrightPage(hydrated), "persona");
    const persona = section.getByTestId("persona-parts");
    const toggle = () =>
      section.getByRole("button", { name: "No badge part", exact: true }).click();
    const seen = () => persona.evaluate(seenIn);
    await caption(
      browser,
      "Persona",
      "No badge part: before (off). The badge is written first, the avatar third.",
    );
    expect(await seen()).toMatchObject({ status: "away", onTheAvatar: true, text: "after" });
    await toggle();
    await caption(browser, "Persona", "No badge part: after (on). The badge is gone.");
    expect(await seen()).toMatchObject({ status: null, text: "after" });
    await toggle();
    await caption(browser, "Persona", "No badge part: off again. The badge is back on the avatar.");
    expect(await seen()).toMatchObject({ status: "away", onTheAvatar: true });
  });

  test("a persona that is a link has one name and one focus ring", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "persona", "Persona");
    const section = inSection(playwrightPage(hydrated), "persona");
    const link = section.getByRole("link", { name: "Mina Sato Opens her page Busy", exact: true });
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
    await caption(browser, "Persona", "Tab moves to the persona that is a link.");
  });
});
