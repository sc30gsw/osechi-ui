import { type Browser, describe } from "@e2e-dev/web";
import { expect, type Screen } from "e2e";
import {
  ownPaletteOf,
  paletteToken,
  primaryPalette,
} from "../../../packages/core/src/color-table.ts";
import { schemeValues, tokenValues } from "../../../scripts/tokens.ts";
import { pageColorScheme } from "#/src/page-color-scheme.ts";
import {
  colorSchemeSection,
  playgroundColorSchemeKey,
  schemeButtons,
  schemeTexts,
} from "#/src/sections/color-scheme-setups.ts";
import { brandPrimaryColor } from "#/src/sections/theme-setups.ts";
import { hydratedMark } from "#/src/hydrated-mark.ts";
import { test } from "#/tests/support/e2e-playground.ts";
import { hydrationTimeout } from "#/tests/support/readiness.ts";
import { styleThroughTheNumber } from "#/tests/support/targets.ts";

const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];
const tokens = tokenValues();
const ownerAttribute = "data-color-scheme";

function written(token: string, scheme: Scheme): string {
  const values = schemeValues(tokens[token] ?? "");
  if (!values) throw new Error(`${token} is not written as light-dark(<light>, <dark>).`);
  return values[scheme];
}

function colourProbe(colour: string): string {
  const probe = document.createElement("i");
  probe.style.color = colour;
  document.body.append(probe);
  const found = getComputedStyle(probe).color;
  probe.remove();
  return found;
}

async function colourOf(browser: Browser, value: string): Promise<string> {
  return browser.evaluate(colourProbe, value);
}

function attributeProbe(name: string): string | null {
  return document.documentElement.getAttribute(name);
}

function attributeOf(browser: Browser): Promise<string | null> {
  return browser.evaluate(attributeProbe, ownerAttribute);
}

async function settledOn(browser: Browser, scheme: string): Promise<void> {
  await expect.poll(() => attributeOf(browser)).toBe(scheme);
}

async function reloadHydrated(browser: Browser): Promise<void> {
  await browser.reload();
  await browser
    .locator(`html[${hydratedMark}]`)
    .waitFor({ state: "attached", timeout: hydrationTimeout });
}

async function prepareSystem(browser: Browser, system: Scheme, stored?: Scheme): Promise<void> {
  await browser.emulateMedia({ colorScheme: system });
  if (stored !== undefined) {
    await browser.evaluate(
      ([key, value]) => {
        localStorage.setItem(key, value);
        return null;
      },
      [playgroundColorSchemeKey, stored],
    );
  }
  await reloadHydrated(browser);
}

async function expectTheScheme(browser: Browser, screen: Screen, scheme: Scheme): Promise<void> {
  const section = screen.getByRole("region", colorSchemeSection);
  const input = section.getByRole("textbox", schemeTexts.pageInput);

  expect(
    await styleThroughTheNumber(browser, browser.locator("body"), "background-color"),
    "the page",
  ).toBe(await colourOf(browser, written("--solix-color-body", scheme)));
  expect(await styleThroughTheNumber(browser, input, "color"), "a component's text").toBe(
    await colourOf(browser, written("--solix-color-text", scheme)),
  );
  expect(
    await styleThroughTheNumber(browser, input, "border-top-color"),
    "a component's border",
  ).toBe(await colourOf(browser, written("--solix-color-border", scheme)));
  expect(
    await styleThroughTheNumber(browser, input, "color-scheme"),
    "a native control follows",
  ).toContain(scheme);
  expect(await section.getByText(schemeTexts.shownInDark).isVisible()).toBe(scheme === "dark");
  expect(await section.getByText(schemeTexts.shownInLight).isVisible()).toBe(scheme === "light");
}

function chosen(screen: Screen, label: string = schemeTexts.chosen) {
  return screen.getByRole("status", label).textContent();
}

async function press(screen: Screen, name: string): Promise<void> {
  await screen.getByRole("region", colorSchemeSection).getByRole("button", name).click();
}

function storedIn(browser: Browser): Promise<string | null> {
  return browser.evaluate((key) => localStorage.getItem(key), playgroundColorSchemeKey);
}

describe("the colour scheme", { tags: ["ported"] }, () => {
  for (const system of schemes) {
    describe(`with the system in the ${system} scheme`, () => {
      const other: Scheme = system === "light" ? "dark" : "light";

      test(
        "hydrated with nothing stored, the provider keeps auto and writes the system's scheme; each button sets, stores, toggles and clears it",
        { tags: ["rule:hydrated-engine-playground"] },
        async ({ hydrated, screen }) => {
          await prepareSystem(hydrated, system);

          await settledOn(hydrated, system);
          expect(await chosen(screen)).toBe(pageColorScheme);
          expect(await chosen(screen, schemeTexts.computed)).toBe(system);
          await expectTheScheme(hydrated, screen, system);
          const brandSolid = paletteToken(ownPaletteOf(brandPrimaryColor), "6");
          expect(
            await styleThroughTheNumber(hydrated, screen.getByTestId("themed"), "background-color"),
          ).toBe(await colourOf(hydrated, written(brandSolid, system)));

          await press(screen, schemeButtons.toggle);
          await settledOn(hydrated, other);
          expect(await chosen(screen)).toBe(other);
          expect(await storedIn(hydrated)).toBe(other);
          await expectTheScheme(hydrated, screen, other);
          expect(
            await styleThroughTheNumber(hydrated, screen.getByTestId("themed"), "background-color"),
            "a provider's primaryColor follows the scheme of its subtree",
          ).toBe(await colourOf(hydrated, written(brandSolid, other)));
          expect(
            await styleThroughTheNumber(
              hydrated,
              screen.getByTestId("default"),
              "background-color",
            ),
          ).toBe(await colourOf(hydrated, written(paletteToken(primaryPalette, "6"), other)));

          await press(screen, schemeButtons[system]);
          await settledOn(hydrated, system);
          expect(await storedIn(hydrated)).toBe(system);

          await press(screen, schemeButtons.auto);
          expect(await storedIn(hydrated)).toBe("auto");
          await settledOn(hydrated, system);

          await press(screen, schemeButtons[other]);
          await settledOn(hydrated, other);
          await press(screen, schemeButtons.clear);
          await settledOn(hydrated, system);
          expect(await chosen(screen)).toBe(pageColorScheme);
          expect(await storedIn(hydrated)).toBeNull();
        },
      );

      test("hydrated with a scheme stored, the provider reads it, and a change of the system's scheme moves auto", async ({
        hydrated,
        screen,
      }) => {
        await prepareSystem(hydrated, system, other);
        await settledOn(hydrated, other);

        expect(await chosen(screen)).toBe(other);
        await press(screen, schemeButtons.auto);
        await settledOn(hydrated, system);
        await hydrated.emulateMedia({ colorScheme: other });
        await settledOn(hydrated, other);
        expect(await chosen(screen, schemeTexts.computed)).toBe(other);
      });
    });
  }
});
