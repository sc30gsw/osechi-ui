import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Browser, describe } from "@e2e-dev/web";
import { expect, type Screen } from "e2e";
import { paletteToken, primaryPalette } from "../../../packages/core/src/color-table.ts";
import { stylePropClass, visibilityClass } from "../../../packages/core/src/style-prop-table.ts";
import { schemeValues, tokenValues } from "../../../scripts/tokens.ts";
import { pageColorScheme } from "#/src/page-color-scheme.ts";
import {
  colorSchemeSection,
  forcedSection,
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
const ownerAttribute = "data-osechi-color-scheme";
const clientScript = "**/assets/**/*.js";
const theBlockedClientScript =
  /^error: <script type="module" nonce="[^"]*" src="\/assets\/[^"]+\.js" async=""><\/script> did not load$/;
const builtStylesheet = readFileSync(
  join(import.meta.dirname, "../../../packages/core/dist/styles.css"),
  "utf8",
);
const attributeValues = [undefined, "light", "dark", "auto"] as const;
type AttributeValue = (typeof attributeValues)[number];
const displayClass = stylePropClass("display", "base");
const shownAs = "flex";
const stylesheetOrigin = "http://color-scheme-stylesheet.test";

function schemeUnder(outer: AttributeValue, inner: AttributeValue, system: Scheme): Scheme {
  const nearest = inner ?? outer ?? "light";
  return nearest === "auto" ? system : nearest;
}

function withScheme(value: AttributeValue): string {
  return value === undefined ? "" : ` ${ownerAttribute}="${value}"`;
}

function nestedSchemes(outer: AttributeValue): string {
  const box = (hides: Scheme, inner: AttributeValue) =>
    `<div data-hides="${hides}" data-inner="${inner}" class="${displayClass} ${visibilityClass(`${hides}Hidden`, true)}" style="--${displayClass}:${shownAs}">box</div>`;
  const sections = attributeValues.map(
    (inner) =>
      `<section${withScheme(inner)}>${schemes.map((hides) => box(hides, inner)).join("")}</section>`,
  );
  return `<!doctype html><html${withScheme(outer)}><head><style>${builtStylesheet}</style></head><body>${sections.join("")}</body></html>`;
}

function overridePage(selector: string, system: Scheme, other: Scheme): string {
  const token = "--osechi-color-text";
  const overridden = "rgb(0, 128, 0)";
  const text = (id: string) => `<p id="${id}" style="color:var(${token})">text</p>`;
  return `<!doctype html><html${withScheme(system)}><head><style>${selector}{${token}:${overridden}}</style><style>${builtStylesheet}</style></head><body>${text("outer")}<section${withScheme(other)}>${text("inner")}</section></body></html>`;
}

const blockedClientTest = test.extend({
  reportsToTheConsole: async ({ platform: _platform }, use) => {
    await use(theBlockedClientScript);
  },
});

function written(token: string, scheme: Scheme): string {
  const values = schemeValues(tokens[token] ?? "");
  if (!values) throw new Error(`${token} is not written as light-dark(<light>, <dark>).`);
  return values[scheme];
}

function fieldSurface(scheme: Scheme): string {
  return `color-mix(in oklab, transparent 0%, ${written("--osechi-color-surface", scheme)})`;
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
  ).toBe(await colourOf(browser, written("--osechi-color-body", scheme)));
  expect(await styleThroughTheNumber(browser, input, "color"), "a component's text").toBe(
    await colourOf(browser, written("--osechi-color-text", scheme)),
  );
  await expect
    .poll(() => styleThroughTheNumber(browser, input, "background-color"), {
      message: "a component's surface",
    })
    .toBe(await colourOf(browser, fieldSurface(scheme)));
  expect(
    await styleThroughTheNumber(browser, input, "color-scheme"),
    "a native control follows",
  ).toContain(scheme);
  expect(await section.getByText(schemeTexts.shownInDark).isVisible()).toBe(scheme === "dark");
  expect(await section.getByText(schemeTexts.shownInLight).isVisible()).toBe(scheme === "light");
}

function storageReadThrows(): void {
  Object.defineProperty(window, "localStorage", {
    get: () => {
      throw new DOMException("The storage is blocked.", "SecurityError");
    },
  });
}

function storageMethodsThrow(): void {
  for (const method of ["getItem", "setItem", "removeItem"] as const) {
    Storage.prototype[method] = () => {
      throw new DOMException("The storage is full.", "QuotaExceededError");
    };
  }
}

async function prepareBrokenStorage(
  browser: Browser,
  system: Scheme,
  breakTheStorage: () => void,
): Promise<void> {
  await browser.emulateMedia({ colorScheme: system });
  await browser.addInitScript(breakTheStorage);
  await reloadHydrated(browser);
}

async function prepareBlockedClient(
  browser: Browser,
  system: Scheme,
  stored: Scheme,
): Promise<void> {
  await browser.emulateMedia({ colorScheme: system });
  await browser.evaluate(
    ([key, value]) => {
      localStorage.setItem(key, value);
      return null;
    },
    [playgroundColorSchemeKey, stored],
  );
  await browser.route(clientScript, (route) => route.abort());
  await browser.reload();
}

function watchSchemeWrites(name: string): void {
  const valuesBeforeEachWrite: (string | null)[] = [];
  new MutationObserver((records) => {
    for (const { target, oldValue } of records) {
      if (target === document.documentElement) valuesBeforeEachWrite.push(oldValue);
    }
  }).observe(document, {
    subtree: true,
    attributeFilter: [name],
    attributeOldValue: true,
  });
  Object.assign(window, { valuesBeforeEachWrite });
}

function writeOrderProbe(name: string): (string | null)[] {
  const values = Reflect.get(window, "valuesBeforeEachWrite") as (string | null)[];
  return [...values.slice(1), document.documentElement.getAttribute(name)];
}

function forcedAttributeProbe([label, name]: string[]): string | null {
  const node = document.querySelector(`section[aria-label="${label}"]`);
  if (node === null) throw new Error(`no section is labelled ${label}`);
  return node.getAttribute(name);
}

function storageEntriesProbe(): Record<string, string> {
  return Object.fromEntries(Object.entries(localStorage));
}

function watchOutputText(label: string): null {
  const output = document.querySelector(`output[aria-label="${label}"]`);
  if (!(output instanceof HTMLOutputElement)) throw new Error(`no output is labelled ${label}`);
  const texts: (string | null)[] = [];
  new MutationObserver(() => texts.push(output.textContent)).observe(output, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  Object.assign(window, { storageEventOutputTexts: texts });
  return null;
}

function outputTextWrites(): (string | null)[] {
  const texts = Reflect.get(window, "storageEventOutputTexts") as (string | null)[];
  return [...texts];
}

function hiddenDisplays(): {
  boxes: { hides: string; inner: string; display: string }[];
} {
  return {
    boxes: [...document.querySelectorAll<HTMLElement>("[data-hides]")].map((box) => ({
      hides: box.dataset.hides ?? "",
      inner: box.dataset.inner ?? "",
      display: getComputedStyle(box).display,
    })),
  };
}

function overrideColours(): { outer: string; inner: string } {
  const colourOf = (id: string) => {
    const node = document.querySelector(`#${id}`);
    if (node === null) throw new Error(`no element has id ${id}`);
    return getComputedStyle(node).color;
  };
  return { outer: colourOf("outer"), inner: colourOf("inner") };
}

async function openStylesheetPage(browser: Browser, system: Scheme, html: string): Promise<void> {
  await browser.emulateMedia({ colorScheme: system });
  await browser.route(`${stylesheetOrigin}/**`, (route) =>
    route.fulfill({ contentType: "text/html", body: html }),
  );
  try {
    await browser.goto(stylesheetOrigin, { waitUntil: "load" });
  } finally {
    await browser.unroute(`${stylesheetOrigin}/**`);
  }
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
          const brandSolid = paletteToken(brandPrimaryColor, "6");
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

      blockedClientTest(
        "with the client blocked, the pre-paint script alone sets the stored scheme",
        async ({ hydrated, screen }) => {
          await prepareBlockedClient(hydrated, system, other);
          try {
            expect(await attributeOf(hydrated)).toBe(other);
            await expectTheScheme(hydrated, screen, other);
          } finally {
            await hydrated.unroute(clientScript);
          }
        },
      );

      test(
        "the scheme on <html> is written by the pre-paint script and then once by the provider, both times the stored scheme, or with nothing stored the system's, and never the default between them",
        { tags: ["rule:engine-system-scheme-playground", "rule:hydrated-playground-provider"] },
        async ({ hydrated }) => {
          await hydrated.emulateMedia({ colorScheme: system });
          await hydrated.addInitScript(watchSchemeWrites, ownerAttribute);
          for (const stored of [other, undefined]) {
            await hydrated.evaluate(
              ([key, value]: [string, string | null]) => {
                if (value === null) {
                  localStorage.removeItem(key);
                } else {
                  localStorage.setItem(key, value);
                }
                return null;
              },
              [playgroundColorSchemeKey, stored ?? null],
            );
            await reloadHydrated(hydrated);
            const scheme = stored ?? system;

            await expect
              .poll(() => hydrated.evaluate(writeOrderProbe, ownerAttribute))
              .toEqual([scheme, scheme]);
          }
        },
      );

      test(
        "a scheme set, cleared, or cleared with the whole storage on another page of the same origin reaches this one through the storage event, and a change of another key does not",
        { tags: ["rule:colour-scheme-manager-gives"] },
        async ({ hydrated, screen, app }) => {
          if (app.baseUrl === undefined) throw new Error("the playground target has no baseUrl");
          await prepareSystem(hydrated, system);
          const firstTab = hydrated.tabs()[0];
          if (firstTab === undefined) throw new Error("the hydrated page is not a tab");
          const secondTab = await hydrated.newTab();

          await hydrated.goto(`${app.baseUrl}/`, { waitUntil: "load" });
          await hydrated
            .locator(`html[${hydratedMark}]`)
            .waitFor({ state: "attached", timeout: hydrationTimeout });
          await settledOn(hydrated, system);

          await firstTab.activate();
          await press(screen, schemeButtons[other]);
          await secondTab.activate();
          await settledOn(hydrated, other);
          expect(await chosen(screen)).toBe(other);
          await hydrated.evaluate(watchOutputText, schemeTexts.chosen);

          await firstTab.activate();
          await hydrated.evaluate(
            ([key, value]) => {
              localStorage.setItem(key, value);
              return null;
            },
            [`${playgroundColorSchemeKey}-of-another-app`, system],
          );
          await press(screen, schemeButtons.clear);
          await secondTab.activate();
          await settledOn(hydrated, system);
          expect(await chosen(screen)).toBe(pageColorScheme);
          expect(
            await hydrated.evaluate(outputTextWrites),
            "another key's change shows nothing",
          ).toEqual([pageColorScheme]);

          await firstTab.activate();
          await press(screen, schemeButtons[other]);
          await secondTab.activate();
          await settledOn(hydrated, other);
          await firstTab.activate();
          await hydrated.evaluate(() => {
            localStorage.clear();
            return null;
          });
          await secondTab.activate();
          await settledOn(hydrated, system);
          expect(await chosen(screen)).toBe(pageColorScheme);
          await secondTab.close();
        },
      );

      test(
        "with the built stylesheet alone, lightHidden and darkHidden follow the nearest data-osechi-color-scheme, the light scheme where no ancestor has one, and an element that is shown keeps the display a style prop gives it",
        { tags: ["rule:lighthidden-darkhidden-hide"] },
        async ({ browser }) => {
          const wrong: string[] = [];
          for (const outer of attributeValues) {
            await openStylesheetPage(browser, system, nestedSchemes(outer));
            const found = await browser.evaluate(hiddenDisplays);
            for (const inner of attributeValues) {
              for (const hides of schemes) {
                const display = found.boxes.find(
                  (box) => box.hides === hides && box.inner === String(inner),
                )?.display;
                const expected = schemeUnder(outer, inner, system) === hides ? "none" : shownAs;
                if (display !== expected) {
                  wrong.push(
                    `${hides}Hidden inside ${inner} inside ${outer}: display is ${display}, not ${expected}`,
                  );
                }
              }
            }
          }

          expect(wrong).toEqual([]);
        },
      );

      test(
        "with the built stylesheet alone, a consumer's override of a colour token on :root is reset inside a nested scheme, and reaches it once the consumer sets it on [data-osechi-color-scheme] too",
        { tags: ["rule:consumer-override-colour-token"] },
        async ({ browser }) => {
          const overridden = "rgb(0, 128, 0)";

          await openStylesheetPage(browser, system, overridePage(":root", system, other));
          expect(await browser.evaluate(overrideColours)).toEqual({
            outer: overridden,
            inner: await colourOf(browser, written("--osechi-color-text", other)),
          });

          await openStylesheetPage(
            browser,
            system,
            overridePage(`:root, [${ownerAttribute}]`, system, other),
          );
          expect(await browser.evaluate(overrideColours)).toEqual({
            outer: overridden,
            inner: overridden,
          });
        },
      );

      test(
        "a provider given forceColorScheme and getRootElement writes the forced scheme on its own element, its controls neither change, store nor clear a scheme, and it leaves <html> to the page's provider",
        { tags: ["rule:provider-given-forcecolorscheme"] },
        async ({ hydrated, screen }) => {
          await prepareSystem(hydrated, system, other);
          await settledOn(hydrated, other);
          const forced = screen.getByRole("region", forcedSection);
          const input = forced.getByRole("textbox", schemeTexts.forcedInput);
          const forcedAttribute = () =>
            hydrated.evaluate(forcedAttributeProbe, [forcedSection, ownerAttribute]);

          await expect.poll(forcedAttribute).toBe("dark");
          expect(await chosen(screen, schemeTexts.forcedChosen)).toBe("dark");
          expect(
            await styleThroughTheNumber(
              hydrated,
              forced.getByText(schemeTexts.forcedShownInDark),
              "display",
            ),
            "lightHidden follows the section's dark scheme, not the page's, and keeps its display",
          ).toBe("flex");
          expect(await forced.getByText(schemeTexts.forcedShownInLight).isVisible()).toBe(false);
          await expect
            .poll(() => styleThroughTheNumber(hydrated, input, "background-color"))
            .toBe(await colourOf(hydrated, fieldSurface("dark")));
          expect(await attributeOf(hydrated)).toBe(other);

          const before = await hydrated.evaluate(storageEntriesProbe);
          expect(before[playgroundColorSchemeKey]).toBe(other);
          for (const control of ["forcedLight", "forcedToggle", "forcedClear"] as const) {
            await forced.getByRole("button", schemeButtons[control]).click();
          }
          expect(await storedIn(hydrated)).toBe(other);
          expect(await chosen(screen)).toBe(other);
          expect(await attributeOf(hydrated)).toBe(other);
          expect(await chosen(screen, schemeTexts.forcedChosen)).toBe("dark");
          expect(await forcedAttribute()).toBe("dark");
          expect(
            await hydrated.evaluate(storageEntriesProbe),
            "a forced provider stores and clears nothing",
          ).toEqual(before);
        },
      );

      for (const [label, breakTheStorage] of [
        ["that throws when it is read", storageReadThrows],
        ["whose every method throws", storageMethodsThrow],
      ] as const) {
        test(`with a storage ${label}, the page still renders the default and each button still switches and clears it`, async ({
          hydrated,
          screen,
        }) => {
          await prepareBrokenStorage(hydrated, system, breakTheStorage);
          await settledOn(hydrated, system);

          await press(screen, schemeButtons[other]);
          await settledOn(hydrated, other);
          await expectTheScheme(hydrated, screen, other);
          await press(screen, schemeButtons.clear);
          await settledOn(hydrated, system);
        });
      }
    });
  }
});
