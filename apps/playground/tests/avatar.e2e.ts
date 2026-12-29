import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  broken,
  failedEarly,
  portraitOfAda,
  portraitOfGrace,
} from "#/src/sections/avatar-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playgroundUrl, playwrightPage } from "#/tests/support/e2e-page.ts";
import { openHydrated, test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly, withParameter } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/AvatarSection.tsx")).extend({
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(/^error: <img [^>]*src="data:image\/png;base64,broken"[^>]*> did not load$/);
  },
});

const shownIn = (root: Element) => ({
  src: root.querySelector("img")?.getAttribute("src") ?? null,
  text: root.textContent,
  icon: root.querySelector("[data-avatar-placeholder-icon]") !== null,
});

describe("Avatar in a freshly hydrated page", () => {
  test("a picture that fails gives way to the initials, a new picture takes their place, and each prop changes how they are drawn", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "avatar", "Avatar");
    const section = inSection(playwrightPage(hydrated), "avatar");
    const avatar = section.getByTestId("avatar-live");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const failedLoads = () => section.locator("output").textContent();
    const becomes = (src: string | null, text: string, icon = false) =>
      expect.poll(() => avatar.evaluate(shownIn)).toEqual({ src, text, icon });
    const placeholder = (property: string) =>
      avatar.evaluate((root, name) => {
        const [first] = root.children;
        if (first === undefined) throw new Error("The avatar is empty.");
        return getComputedStyle(first).getPropertyValue(name);
      }, property);
    const width = () => avatar.evaluate((root) => root.getBoundingClientRect().width);
    const radius = () => avatar.evaluate((root) => getComputedStyle(root).borderTopLeftRadius);

    await caption(browser, "Avatar", "Broken address: before (off). Ada's picture is shown.");
    await becomes(portraitOfAda, "");
    expect(await failedLoads()).toBe("0");
    await toggle("Broken address");
    await becomes(null, "AL");
    await caption(
      browser,
      "Avatar",
      "Broken address: after (on). The picture failed, so the initials AL are shown.",
    );
    expect(await failedLoads()).toBe("1");

    await caption(browser, "Avatar", "Another person: before (off). The initials are Ada's.");
    await toggle("Another person");
    await becomes(null, "GH");
    await caption(browser, "Avatar", "Another person: after (on). The initials are GH.");
    expect(await failedLoads()).toBe("1");
    await toggle("Broken address");
    await becomes(portraitOfGrace, "");
    await caption(
      browser,
      "Avatar",
      "Broken address: off again. The new address is tried, and Grace's picture is shown.",
    );

    await caption(browser, "Avatar", "No address: before (off). The picture is shown.");
    await toggle("No address");
    await becomes(null, "GH");
    await caption(browser, "Avatar", "No address: after (on). The initials are shown at once.");

    await caption(browser, "Avatar", "No name: before (off). The initials are shown.");
    await toggle("No name");
    await becomes(null, "", true);
    await caption(browser, "Avatar", "No name: after (on). An icon of a person is shown.");
    await toggle("No name");
    await becomes(null, "GH");

    const neutral = await placeholder("background-color");
    await caption(browser, "Avatar", "Colour of the name: before (off). It is neutral.");
    await toggle("Colour of the name");
    const ofGrace = await placeholder("background-color");
    await caption(
      browser,
      "Avatar",
      "Colour of the name: after (on). The colour comes from the name Grace Hopper.",
    );
    expect(ofGrace).not.toBe(neutral);
    await toggle("Another person");
    await becomes(null, "AL");
    await caption(browser, "Avatar", "Another name has another colour.");
    expect(await placeholder("background-color")).not.toBe(ofGrace);
    await toggle("Colour of the name");
    expect(await placeholder("background-color")).toBe(neutral);

    await caption(browser, "Avatar", "Teal: before (off). It is neutral.");
    await toggle("Teal");
    await caption(browser, "Avatar", "Teal: after (on). It is a soft teal.");
    expect(await avatar.getAttribute("data-variant")).toBe("light");
    expect(await placeholder("background-color")).not.toBe(neutral);

    await caption(browser, "Avatar", "Outline: before (off). No border is seen.");
    expect(await placeholder("border-top-color")).toBe("rgba(0, 0, 0, 0)");
    await toggle("Outline");
    await caption(browser, "Avatar", "Outline: after (on). A teal border is around it.");
    expect(await placeholder("border-top-color")).toBe(await placeholder("color"));

    await caption(browser, "Avatar", "Large: before (off). It is 40 pixels wide.");
    expect(await width()).toBeCloseTo(40);
    await toggle("Large");
    await caption(browser, "Avatar", "Large: after (on). It is 96 pixels, with larger initials.");
    expect(await width()).toBeCloseTo(96);

    await caption(browser, "Avatar", "Small radius: before (off). It is a circle.");
    expect(await radius()).toBe("9999px");
    await toggle("Small radius");
    await caption(browser, "Avatar", "Small radius: after (on). It is a square, rounded a little.");
    expect(await radius()).toBe("4px");
  });

  test("the avatars of a group lie over one another, by more with a wider spacing, and a link among them shows its focus ring", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "avatar", "Avatar.Group");
    const section = inSection(playwrightPage(hydrated), "avatar");
    const group = section.getByTestId("avatar-group");
    const steps = () =>
      group.evaluate((root) =>
        [...root.children]
          .map((child) => child.getBoundingClientRect().left)
          .flatMap((left, at, lefts) =>
            at === 0 ? [] : [Math.round((left - (lefts[at - 1] ?? 0)) * 100) / 100],
          ),
      );
    await caption(browser, "Avatar.Group", "Wide overlap: before (off). Each lies 8 pixels over.");
    expect(await steps()).toEqual([32, 32, 32]);
    await section.getByRole("button", { name: "Wide overlap", exact: true }).click();
    await caption(browser, "Avatar.Group", "Wide overlap: after (on). Each lies 20 pixels over.");
    expect(await steps()).toEqual([20, 20, 20]);
    await section.getByRole("button", { name: "Wide overlap", exact: true }).click();

    const link = group.getByRole("link", { name: "MS", exact: true });
    await browser.evaluate((id) => {
      const root = document.getElementById(id);
      if (root === null) throw new Error("The page holds no section.");
      root.tabIndex = -1;
      root.focus();
      return null;
    }, "avatar");
    await hydrated.keyboard.press("Tab");
    const focused = () =>
      link.evaluate((root) => [
        root === document.activeElement,
        getComputedStyle(root).outlineStyle,
      ]);
    expect(await focused()).toEqual([true, "solid"]);
    await caption(browser, "Avatar.Group", "Tab moves to the avatar that is a link.");
  });

  test("a group shows as many avatars as max and counts the others, from total when it is given, in a counter the app can draw", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "avatar", "Avatar.Group");
    const section = inSection(playwrightPage(hydrated), "avatar");
    const group = section.getByTestId("avatar-counted");
    const toggle = (name: string) => section.getByRole("button", { name, exact: true }).click();
    const becomes = (expected: string[]) =>
      expect
        .poll(() => group.evaluate((root) => Array.from(root.children, (each) => each.textContent)))
        .toEqual(expected);

    await caption(browser, "Avatar.Group", "Everyone: before (off). Three of five, and +2.");
    await becomes(["JM", "MS", "OD", "+2"]);
    await toggle("Everyone");
    await becomes(["JM", "MS", "OD", "LW", "ES"]);
    await caption(browser, "Avatar.Group", "Everyone: after (on). All five, and no counter.");
    await toggle("Everyone");
    await becomes(["JM", "MS", "OD", "+2"]);

    await caption(browser, "Avatar.Group", "Of twelve: before (off). It counts the five here.");
    await toggle("Of twelve");
    await becomes(["JM", "MS", "OD", "+9"]);
    await caption(browser, "Avatar.Group", "Of twelve: after (on). It counts from twelve.");

    await caption(browser, "Avatar.Group", "Own counter: before (off). It says +9.");
    await toggle("Own counter");
    await becomes(["JM", "MS", "OD", "9…"]);
    await caption(browser, "Avatar.Group", "Own counter: after (on). The app draws a teal one.");
  });

  test("the colour of a name comes from the colours the app allows", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "avatar", "Avatar");
    const section = inSection(playwrightPage(hydrated), "avatar");
    const coloursIn = (id: string) =>
      section.getByTestId(id).evaluate((root) => {
        const colours = Array.from(root.children, ({ firstElementChild: shown }) =>
          shown === null ? "" : getComputedStyle(shown).backgroundColor,
        );
        return new Set(colours).size;
      });
    await caption(browser, "Avatar", "Five names: each takes one of all the colours.");
    expect(await coloursIn("avatar-names")).toBeGreaterThan(2);
    await caption(browser, "Avatar", "The same names with teal and grape allowed: two colours.");
    expect(await coloursIn("avatar-chosen-colours")).toBe(2);
  });

  test("a picture that failed before the page was hydrated gives way to the initials", async ({
    app,
    browser,
    hydrated,
    pagePath,
  }) => {
    const path = withParameter(pagePath, failedEarly);
    const markup = await (await fetch(playgroundUrl(app, path))).text();
    const served = markup.slice(markup.indexOf(`data-testid="${failedEarly}"`));
    expect(served.match(/<img[^>]*>/)?.[0]).toContain(`src="${broken}"`);

    await openHydrated(app, browser, path);
    await focusOn(browser, "avatar", "Avatar");
    const avatar = inSection(playwrightPage(hydrated), "avatar").getByTestId(failedEarly);
    await expect
      .poll(() => avatar.evaluate(shownIn))
      .toEqual({ src: null, text: "AL", icon: false });
    await caption(
      browser,
      "Avatar",
      "The server sent a broken address, and the last avatar shows its initials after hydration.",
    );
  });
});
