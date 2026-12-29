import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { defaultTheme } = (await import("#/dist/index.js")) as typeof Library;

const scales = {
  spacing: "spacing",
  radius: "radius",
  fontSizes: "font-size",
  lineHeights: "line-height",
  shadows: "shadow",
} as const;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const oneSpaced = (value: string) => value.trim().split(/\s+/).join(" ");

function tokensOf(sheet: CSSStyleSheet): string[] {
  const inRules = (rules: CSSRuleList): string[] =>
    [...rules].flatMap((rule) => {
      if (rule instanceof CSSStyleRule) return [...rule.style];
      return rule instanceof CSSLayerBlockRule ? inRules(rule.cssRules) : [];
    });
  return [...new Set(inRules(sheet.cssRules))];
}

test("defaultTheme holds each size, shadow and font of the library's stylesheet, at its value there", () => {
  const probe = document.createElement("div");
  document.body.append(probe);
  const page = getComputedStyle(document.documentElement);
  const read = (value: string) => {
    probe.style.setProperty("--probe", value);
    return oneSpaced(getComputedStyle(probe).getPropertyValue("--probe"));
  };
  const held: [token: string, value: string][] = [
    ...Object.entries(scales).flatMap(([key, scale]) =>
      Object.entries(defaultTheme[key as keyof typeof scales]).map(
        ([size, value]): [string, string] => [`--osechi-${scale}-${size}`, String(value)],
      ),
    ),
    ["--osechi-font-family", defaultTheme.fontFamily],
    ["--osechi-font-family-monospace", defaultTheme.fontFamilyMonospace],
    ["--osechi-font-family-headings", defaultTheme.headings.fontFamily],
    ["--osechi-font-weight-headings", defaultTheme.headings.fontWeight],
    ["--osechi-text-wrap-headings", defaultTheme.headings.textWrap],
    ...Object.entries(defaultTheme.fontWeights).map(([weight, value]): [string, string] => [
      `--osechi-font-weight-${weight}`,
      value,
    ]),
  ];
  try {
    expect(held.map(([token, value]) => [token, read(value)])).toEqual(
      held.map(([token]) => [token, oneSpaced(page.getPropertyValue(token))]),
    );
    const themed =
      /^--osechi-(?:spacing|radius|font-size|line-height|shadow|font-family|text-wrap)\b/;
    expect(
      tokensOf(stylesheet.sheet as CSSStyleSheet)
        .filter((token) => themed.test(token))
        .toSorted(),
    ).toEqual(held.flatMap(([token]) => (themed.test(token) ? [token] : [])).toSorted());
  } finally {
    probe.remove();
  }
});
