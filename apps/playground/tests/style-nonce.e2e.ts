import { join } from "node:path";
import { type Browser, describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { behaviourSdkHiddenRule } from "../../../packages/core/build-pipeline.mjs";
import { libraryStyleMark } from "../../../packages/core/src/style-prop-table.ts";
import { policyHeader } from "#/src/middleware.ts";
import { themedByTheProvider, themedSpacing, themeNames } from "#/src/sections/theme-setups.ts";
import { type Expected } from "../../../scripts/expected-values.ts";
import { playgroundUrl } from "#/tests/support/e2e-page.ts";
import { openHydrated, type StyleOf, test as base } from "#/tests/support/e2e-playground.ts";
import { showsSections, wholePageInParts } from "#/tests/support/shows-only.ts";

const test = base.extend(showsSections(["TabsSection", "ThemeSection"]));

const sdkHiddenRule = behaviourSdkHiddenRule(join(import.meta.dirname, "../../../packages/core"));

type NonceInspection = {
  libraryThemeTexts: string[];
  metaNonce: string | null;
  styleNonces: string[];
  styleTexts: string[];
  uniqueStyleNonces: string[];
};

function inspectNonceStyles([mark, themeAttribute]: [string, string]): NonceInspection {
  const libraryStyles = [...document.querySelectorAll(`style[${mark}]`)];
  return {
    libraryThemeTexts: libraryStyles
      .map((element) => element.textContent ?? "")
      .filter((text) => text.includes(themeAttribute)),
    metaNonce: (document.querySelector("meta[nonce]") as HTMLMetaElement | null)?.nonce ?? null,
    styleNonces: [...document.querySelectorAll("style")].map((element) => element.nonce),
    styleTexts: [...document.querySelectorAll("style")].map((element) => element.textContent ?? ""),
    uniqueStyleNonces: [
      ...new Set([...document.querySelectorAll("style")].map((element) => element.nonce)),
    ],
  };
}

async function inPixels(browser: Browser, length: string): Promise<string> {
  return browser.evaluate((value) => {
    const probe = document.createElement("div");
    probe.style.width = value;
    document.body.append(probe);
    const width = getComputedStyle(probe).width;
    probe.remove();
    return width;
  }, length);
}

function cssText(pattern: string): string {
  return pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function expectNonceState(
  browser: Browser,
  nonce: string,
  metaNonce: string | null,
): Promise<void> {
  const inspection = await browser.evaluate(inspectNonceStyles, [
    libraryStyleMark,
    themedByTheProvider,
  ]);
  expect(inspection.metaNonce).toEqual(metaNonce);
  expect(
    inspection.uniqueStyleNonces,
    "every style nonce is the page's nonce, whether the server or the UI SDK added the element",
  ).toEqual([nonce]);
  expect(
    inspection.libraryThemeTexts.length,
    "exactly one library style element is in the page",
  ).toEqual(1);
  expect(
    inspection.styleTexts.some((text) => text === sdkHiddenRule),
    "the SDK hidden rule is in the library layer with scripts on",
  ).toEqual(true);
  const selector = `:where([${themedByTheProvider}])`;
  expect(
    new RegExp(
      `${cssText(selector)}\\s*\\{\\s*--osechi-spacing-md:\\s*${cssText(themedSpacing.md)}`,
    ).test(inspection.libraryThemeTexts[0] ?? ""),
    "the selector the provider configures scopes the themed spacing token in the library's style",
  ).toBe(true);
}

async function expectThemeSpacing({
  browser,
  expected,
  styleOf,
}: {
  browser: Browser;
  expected: Expected;
  styleOf: StyleOf;
}): Promise<void> {
  expect(await styleOf({ text: themeNames.themed }, "--osechi-spacing-md")).toBe(themedSpacing.md);
  expect(await styleOf({ text: themeNames.themed }, "padding-top")).toBe(
    await inPixels(browser, themedSpacing.md),
  );
  expect(await styleOf({ text: themeNames.untouched }, "padding-top")).toBe(
    await inPixels(browser, expected("--osechi-spacing-md")),
  );
}

describe("style nonce", () => {
  test("every <style> on it carries the page's nonce, the policy refuses none, and the theme stays under its selector, where it sets a Box's padding", async ({
    expectedLiteral,
    hydrated,
    styleOf,
  }) => {
    const inspection = await hydrated.evaluate(inspectNonceStyles, [
      libraryStyleMark,
      themedByTheProvider,
    ]);
    const nonce = inspection.metaNonce;
    if (nonce === null) throw new Error("the served page has no meta nonce");
    await expectNonceState(hydrated, nonce, nonce);

    await expectThemeSpacing({ browser: hydrated, expected: expectedLiteral, styleOf });
  });

  test("every <style> that any section of the playground adds carries the nonce of its page", async ({
    app,
    browser,
  }) => {
    for (const part of wholePageInParts) {
      await openHydrated(app, browser, part);
      const { metaNonce, uniqueStyleNonces } = await browser.evaluate(inspectNonceStyles, [
        libraryStyleMark,
        themedByTheProvider,
      ]);
      expect(metaNonce, part).toEqual(expect.any(String));
      expect(uniqueStyleNonces, part).toEqual([metaNonce]);
    }
  });

  test("a hydrated page without a meta nonce still nonces every runtime style", async ({
    app,
    browser,
    expectedLiteral,
    hydrated,
    pagePath,
    styleOf,
  }) => {
    let nonce: string | undefined;
    await browser.route(playgroundUrl(app, pagePath), async (route) => {
      const response = await route.fetch();
      const header = response.headers[policyHeader.toLowerCase()] ?? "";
      nonce = /style-src[^;]*'nonce-([^']+)'/.exec(header)?.[1];
      const body = (await response.text()).replace(/<meta [^>]*\bnonce="[^"]*"[^>]*>/g, "");
      await route.fulfill({
        body,
        contentType: response.headers["content-type"],
        headers: response.headers,
        status: response.status,
      });
    });
    await browser.reload();
    await browser.locator("html[data-hydrated]").waitFor({ state: "attached" });
    if (nonce === undefined) throw new Error("the served page has no nonce in its CSP");

    await expectNonceState(hydrated, nonce, null);
    await expectThemeSpacing({ browser: hydrated, expected: expectedLiteral, styleOf });
  });
});
