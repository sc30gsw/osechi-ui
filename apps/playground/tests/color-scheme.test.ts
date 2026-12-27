import type { Browser, BrowserContextOptions, Page } from "playwright";
import { describe, expect, inject, test } from "vite-plus/test";
import { schemeValues, tokenValues } from "../../../scripts/tokens";
import { elementsOf, valuesOf } from "../../../packages/core/tests/markup";
import { policyHeader } from "#/src/middleware.ts";
import { pageColorScheme } from "#/src/page-color-scheme.ts";
import {
  colorSchemeSection,
  playgroundColorSchemeKey,
  schemeTexts,
} from "#/src/sections/color-scheme-setups.ts";
import { opened } from "#/tests/support/opening.ts";
import { computed, inEveryEngine } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");
const ownerAttribute = "data-osechi-color-scheme";
const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];
const tokens = tokenValues();
function written(token: string, scheme: Scheme): string {
  const values = schemeValues(tokens[token] ?? "");
  if (!values) throw new Error(`${token} is not written as light-dark(<light>, <dark>).`);
  return values[scheme];
}

function fieldSurface(scheme: Scheme): string {
  return `color-mix(in oklab, transparent 0%, ${written("--osechi-color-surface", scheme)})`;
}

async function colourOf(page: Page, value: string): Promise<string> {
  return page.evaluate((colour) => {
    const probe = document.createElement("i");
    probe.style.color = colour;
    document.body.append(probe);
    const found = getComputedStyle(probe).color;
    probe.remove();
    return found;
  }, value);
}

type Opened = { page: Page; problems: string[]; close: () => Promise<void> };

async function open(
  browser: Browser,
  scheme: Scheme,
  options: BrowserContextOptions & { stored?: string } = {},
): Promise<Opened> {
  const { stored, ...contextOptions } = options;
  const context = await browser.newContext({ colorScheme: scheme, ...contextOptions });
  if (stored !== undefined) {
    await context.addInitScript(
      ([key, value]) => {
        if (!sessionStorage.getItem("seeded")) {
          localStorage.setItem(key, value);
          sessionStorage.setItem("seeded", "yes");
        }
      },
      [playgroundColorSchemeKey, stored],
    );
  }
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  const hydrates = contextOptions.javaScriptEnabled !== false;
  await opened(page, url, hydrates ? "hydrated" : "load");
  return { page, problems, close: () => context.close() };
}

function attributeOf(page: Page): Promise<string | null> {
  return page.evaluate((name) => document.documentElement.getAttribute(name), ownerAttribute);
}

async function expectTheScheme(page: Page, scheme: Scheme): Promise<void> {
  const section = page.getByRole("region", { name: colorSchemeSection });
  const input = section.getByRole("textbox", { name: schemeTexts.pageInput });

  expect(await computed(page.locator("body"), "background-color"), "the page").toBe(
    await colourOf(page, written("--osechi-color-body", scheme)),
  );
  expect(await computed(input, "color"), "a component's text").toBe(
    await colourOf(page, written("--osechi-color-text", scheme)),
  );
  await expect
    .poll(() => computed(input, "background-color"), { message: "a component's surface" })
    .toBe(await colourOf(page, fieldSurface(scheme)));
  expect(await computed(input, "color-scheme"), "a native control follows").toContain(scheme);
  expect(await section.getByText(schemeTexts.shownInDark).isVisible()).toBe(scheme === "dark");
  expect(await section.getByText(schemeTexts.shownInLight).isVisible()).toBe(scheme === "light");
}

test("the server writes the page's scheme on <html> and, in <head>, one script with the page's nonce that sets the scheme before the page paints", async () => {
  const response = await fetch(url);
  const nonce = /'nonce-([^']+)'/.exec(response.headers.get(policyHeader) ?? "")?.[1];
  const html = await response.text();
  const [root] = elementsOf(html).filter(({ tag }) => tag === "html");
  const head = html.slice(0, html.indexOf("</head>"));
  const prePaint = [...head.matchAll(/(<script[^>]*>)([^<]*)<\/script>/g)].filter(([, , text]) =>
    text.includes(JSON.stringify(playgroundColorSchemeKey)),
  );

  expect(nonce).toBeDefined();
  expect(valuesOf(root, ownerAttribute)).toEqual([pageColorScheme]);
  expect(prePaint).toHaveLength(1);
  expect(prePaint.map(([, tag]) => valuesOf(elementsOf(tag)[0], "nonce"))).toEqual([[nonce]]);
});

inEveryEngine((browser) => {
  describe.each(schemes)("with the system in the %s scheme", (system) => {
    test(
      "with scripts off, auto follows the system: the tokens, color-scheme and lightHidden or darkHidden",
      { tags: ["rule:engine-system-scheme-playground"] },
      async () => {
        const { page, close } = await open(browser(), system, { javaScriptEnabled: false });

        expect(await attributeOf(page)).toBe(pageColorScheme);
        await expectTheScheme(page, system);
        await close();
      },
    );
  });
});
