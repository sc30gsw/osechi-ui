import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  themeSurfacesGiven,
  themeSurfacesId,
  themeSurfacesNames,
  themeSurfacesPanelId,
  themeSurfacesSchemes,
  themeSurfacesSwitches,
  themeSurfacesTokens,
} from "#/src/sections/theme-surfaces-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/ThemeSurfacesSection.tsx"));
const component = "theme.surfaces";

function inRgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  return `rgb(${red}, ${green}, ${blue})`;
}

describe("the surfaces of a theme in the playground", () => {
  test("a press gives the page, the card, the tabs, the code and the fields of each scheme the colours of the app", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSurfacesId, component);
    const section = inSection(playwrightPage(hydrated), themeSurfacesId);
    const panels = themeSurfacesSchemes.map((scheme) =>
      section.getByTestId(themeSurfacesPanelId(scheme)),
    );
    const still = { image: "surfaces-schemes", parts: panels };
    const painted = async (at: number) => {
      const ground = (element: Element) => getComputedStyle(element).backgroundColor;
      const panel = panels[at];
      return {
        page: await panel.evaluate(ground),
        card: await panel.locator(":scope > *").first().evaluate(ground),
        sunken: await panel.getByRole("tablist").evaluate(ground),
        muted: await panel.getByText(themeSurfacesNames.code, { exact: true }).evaluate(ground),
        input: await panel.getByRole("textbox", { name: themeSurfacesNames.dish }).evaluate(ground),
      };
    };
    const given = themeSurfacesSchemes.map((scheme) => {
      const { page, panel, sunken, muted, input } = themeSurfacesGiven[scheme];
      return {
        page: inRgb(page),
        card: inRgb(panel),
        sunken: inRgb(sunken),
        muted: inRgb(muted),
        input: inRgb(input),
      };
    });

    const before = [await painted(0), await painted(1)];
    for (const [at, scheme] of themeSurfacesSchemes.entries()) {
      expect(before[at], scheme).not.toEqual(given[at]);
    }
    await caption(browser, component, "変える前：surfaces なし。部品はライブラリの背景色。", still);
    await section.getByRole("button", { name: themeSurfacesSwitches.surfaces }).click();
    await expect.poll(async () => [await painted(0), await painted(1)]).toEqual(given);
    await caption(
      browser,
      component,
      "変えた後：ページ、カード、タブの台、Code と Pill、入力欄が、明暗それぞれアプリの色になる。",
      still,
    );
    await section.getByRole("button", { name: themeSurfacesSwitches.surfaces }).click();
    await expect.poll(async () => [await painted(0), await painted(1)]).toEqual(before);
  });

  test("a press gives the empty track of Progress and the success message colours of their own", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, themeSurfacesId, "track と success の色");
    const section = inSection(playwrightPage(hydrated), themeSurfacesId);
    const panels = themeSurfacesSchemes.map((scheme) =>
      section.getByTestId(themeSurfacesPanelId(scheme)),
    );
    const still = {
      image: "surfaces-tokens",
      parts: panels.flatMap((panel) => [
        panel.getByText(themeSurfacesNames.success, { exact: true }),
        panel.getByRole("progressbar", { name: themeSurfacesNames.progress }).locator(".."),
      ]),
    };
    const message = panels[0].getByText(themeSurfacesNames.success, { exact: true });
    const colour = () => message.evaluate((element) => getComputedStyle(element).color);
    const own = inRgb(themeSurfacesTokens["--osechi-color-success"]);
    expect(await colour()).not.toBe(own);
    await caption(browser, component, "変える前：成功の文は緑、進み具合の空きは灰色。", still);
    await section.getByRole("button", { name: themeSurfacesSwitches.tokens }).click();
    await expect.poll(colour).toBe(own);
    const track = panels[0]
      .getByRole("progressbar", { name: themeSurfacesNames.progress })
      .locator("..");
    await expect
      .poll(() => track.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe(inRgb(themeSurfacesTokens["--osechi-color-track"]));
    await caption(
      browser,
      component,
      "変えた後：成功の文、線と Switch の空きがアプリの色になる。",
      still,
    );
  });
});
