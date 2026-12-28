import { expect, test } from "vite-plus/test";
import type { BoxProps } from "#/src/index.ts";
import { render, renderUnderTheme } from "#/tests/fixture-markup.ts";
import { inRem } from "#/tests/in-rem.ts";
import { declarationsIn, partElementOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

function written(props: BoxProps): Record<string, string> {
  const root = rootElementOf(render("Box", props));
  return Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]));
}

test.each([
  ["text", "--osechi-font-family"],
  ["mono", "--osechi-font-family-monospace"],
  ["monospace", "--osechi-font-family-monospace"],
  ["heading", "--osechi-font-family-headings"],
  ["headings", "--osechi-font-family-headings"],
])("ff=%s reads the theme's font family token %s", (ff, token) => {
  expect(written({ ff })).toEqual({ "--sx-ff": `var(${token})` });
});

test("ff given a family that is no keyword writes the family as given", () => {
  expect(written({ ff: "Georgia, serif" })).toEqual({ "--sx-ff": "Georgia, serif" });
});

const brand = [
  "#f0f4ff",
  "#dbe4ff",
  "#bac8ff",
  "#91a7ff",
  "#748ffc",
  "#5c7cfa",
  "#4c6ef5",
  "#4263eb",
  "#3b5bdb",
  "#364fc7",
];

function writtenUnder(theme: object, props: BoxProps): Record<string, string> {
  const root = partElementOf(renderUnderTheme("Box", theme, props), "osechi-Box-root");
  return Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]));
}

test.each([
  ["a unitless width is pixels in rem", "2 solid", `${inRem(0.125)} solid`],
  ["a width in pixels is written in rem", "1px solid", `${inRem(0.0625)} solid`],
  ["a width in rem stays as given", "1rem solid", "1rem solid"],
  [
    "a palette's shade reads its token",
    "1px solid red.8",
    `${inRem(0.0625)} solid var(--osechi-color-red-8)`,
  ],
  [
    "a palette reads its solid shade",
    "1px solid red",
    `${inRem(0.0625)} solid var(--osechi-color-red-6)`,
  ],
  ["a CSS colour stays as given", "1rem solid #000", "1rem solid #000"],
  [
    "a colour with spaces stays whole",
    "1rem solid rgba(0, 0, 0, .12)",
    "1rem solid rgba(0, 0, 0, .12)",
  ],
  [
    "runs of spaces count as one",
    "1px     solid    red   ",
    `${inRem(0.0625)} solid var(--osechi-color-red-6)`,
  ],
  [
    "dimmed reads the muted token",
    "1px solid dimmed",
    `${inRem(0.0625)} solid var(--osechi-color-muted)`,
  ],
  [
    "a colour token reads as it does for bg",
    "1px solid error",
    `${inRem(0.0625)} solid var(--osechi-color-error)`,
  ],
  ["a colour is read with no width", "solid red.6", "solid var(--osechi-color-red-6)"],
  [
    "the parts come in any order",
    "red.8 dashed 1px",
    `var(--osechi-color-red-8) dashed ${inRem(0.0625)}`,
  ],
  [
    "a computed width stays whole",
    "calc(1px * 2) solid red.8",
    "calc(1px * 2) solid var(--osechi-color-red-8)",
  ],
])("bd: %s", (_, bd, value) => {
  expect(written({ bd })).toEqual({ "--sx-bd": value });
});

test("bd given a number writes it as pixels in rem", () => {
  expect(written({ bd: 1 })).toEqual({ "--sx-bd": inRem(0.0625) });
});

test("bd reads the shade of a palette the theme adds", () => {
  expect(writtenUnder({ colors: { brand } }, { bd: "2px solid brand.3" })).toEqual({
    "--sx-bd": `${inRem(0.125)} solid var(--osechi-color-brand-3)`,
  });
});

const inLight = (light: string, dark: string) =>
  `var(--osechic-in-dark,${light}) var(--osechic-in-light,${dark})`;

test.each([
  ["c", "dimmed", "var(--osechi-color-muted)"],
  ["bg", "dimmed", "var(--osechi-color-muted)"],
  ["c", "bright", inLight("var(--osechi-color-black,#000)", "var(--osechi-color-white,#fff)")],
  ["c", "error", "var(--osechi-color-error)"],
  ["bg", "red.5", "var(--osechi-color-red-5)"],
  ["bg", "#fefefe", "#fefefe"],
])("%s=%s writes %s", (prop, value, expected) => {
  expect(written({ [prop]: value })).toEqual({ [`--sx-${prop}`]: expected });
});

test.each([
  ["bg", "brand.3", "var(--osechi-color-brand-3)"],
  ["c", "brand", "var(--osechi-color-brand-6)"],
])("%s=%s reads a palette the theme adds as %s", (prop, value, expected) => {
  expect(writtenUnder({ colors: { brand } }, { [prop]: value })).toEqual({
    [`--sx-${prop}`]: expected,
  });
});

test("bd keeps its style and width words when the theme names palettes after them", () => {
  const colors = { solid: brand, medium: brand };
  expect(writtenUnder({ colors }, { bd: "medium solid red" })).toEqual({
    "--sx-bd": "medium solid var(--osechi-color-red-6)",
  });
});

test.each([
  ["2px solid medium", `${inRem(0.125)} solid var(--osechi-color-medium-6)`],
  ["medium 2px solid", `var(--osechi-color-medium-6) ${inRem(0.125)} solid`],
  ["thin solid medium", "thin solid var(--osechi-color-medium-6)"],
  ["1px solid solid", `${inRem(0.0625)} solid var(--osechi-color-solid-6)`],
  ["solid medium", "solid medium"],
])(
  "bd=%s reads a palette named after a keyword as the colour once that place is taken",
  (bd, value) => {
    const colors = { solid: brand, medium: brand };
    expect(writtenUnder({ colors }, { bd })).toEqual({ "--sx-bd": value });
  },
);

test("bg given a palette with no shade takes the theme's primaryShade in each scheme", () => {
  expect(writtenUnder({ primaryShade: { light: 4, dark: 8 } }, { bg: "red" })).toEqual({
    "--sx-bg": inLight("var(--osechi-color-red-4)", "var(--osechi-color-red-8)"),
  });
});

test.each([
  ["m", "-md", "calc(var(--osechi-spacing-md) * -1)"],
  ["w", "-xs", "calc(var(--osechi-spacing-xs) * -1)"],
  ["m", "-2xl", "-2xl"],
])("%s=%s, a spacing key after a minus, writes %s", (prop, value, expected) => {
  expect(written({ [prop]: value })).toEqual({ [`--sx-${prop}`]: expected });
});

test.each([
  ["m", "10px", inRem(0.625)],
  ["p", "-10px", inRem(-0.625)],
  ["w", "100", inRem(6.25)],
  ["bdrs", "12px", inRem(0.75)],
  ["fz", "12px", inRem(0.75)],
  ["m", "10px 20px", `${inRem(0.625)} ${inRem(1.25)}`],
  ["w", "1rem", "1rem"],
  ["w", "50%", "50%"],
  ["w", "calc(100% - 10px)", "calc(100% - 10px)"],
  ["p", "0 calc(10px * 2 + 4px)", "0rem calc(10px * 2 + 4px)"],
  ["m", "min(10px, 2vw) 10px", `min(10px, 2vw) ${inRem(0.625)}`],
  ["lts", "10px", "10px"],
  ["top", "10px", "10px"],
  ["lh", "12px", "12px"],
])(
  "%s=%s writes %s: a length of a spacing, radius or font size prop in pixels or with no unit is in rem",
  (prop, value, expected) => {
    expect(written({ [prop]: value })).toEqual({ [`--sx-${prop}`]: expected });
  },
);

test.each([
  [{ ff: "toString" }, { "--sx-ff": "toString" }],
  [{ c: "toString" }, { "--sx-c": "toString" }],
  [{ bg: "constructor" }, { "--sx-bg": "constructor" }],
  [{ bd: "1px solid hasOwnProperty" }, { "--sx-bd": `${inRem(0.0625)} solid hasOwnProperty` }],
] satisfies [BoxProps, Record<string, string>][])(
  "%o names no keyword or named colour through an object's own keys, so it is written as given",
  (props, declared) => {
    expect(written(props)).toEqual(declared);
  },
);

const image = "url(data:image/svg+xml;base64,PHN2Zy8+)";

test.each([
  ["bg", image],
  ["bg", 'url("data:image/svg+xml;utf8,%3Csvg/%3E") center / cover'],
  ["bg", "url('/tile;v=2.png')"],
  ["bg", 'url("/a{1}.png")'],
  ["ff", '"Semi;colon", serif'],
])("%s=%s is written as given, its semicolon or brace inside a URL or a string", (prop, value) => {
  const [style = ""] = valuesOf(rootElementOf(render("Box", { [prop]: value })), "style");
  expect(String(style).replaceAll("&quot;", '"')).toBe(`--sx-${prop}:${value}`);
});

test.each([
  "red; color: blue",
  'url("/a.png"); color: blue',
  'url("/a.png; color: blue',
  "url(/a.png; color: blue",
  "url(/a b.png); color: blue",
  "url(/a b;c.png)",
  "'a\n; color: blue'",
  "red } body { color: blue",
  "/* ; color: blue",
  '<!--url(a"b);color:red;--x:")',
  'url("a;b"',
  'rgb(url("a;b")',
  'url("a;b")\\',
  '\\\nurl(a/*)"*/);color:red;--x:("',
])("%j is left out, as it would end its declaration", (value) => {
  const root = rootElementOf(render("Box", { bg: value, p: value, bd: value }));
  expect(root).not.toContain("--sx-");
});
