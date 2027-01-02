import { expect, test } from "vite-plus/test";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { codeTextOn, markColorIn } from "#/src/mark-colors.ts";
import { virtualColor } from "#/src/theme-palettes.ts";

const theme: OsechiTheme = {
  colors: {
    byNight: virtualColor({ name: "byNight", light: "red", dark: "monochrome" }),
    byDay: virtualColor({ name: "byDay", light: "monochrome", dark: "red" }),
  },
};

test.each([
  [undefined, "var(--osechi-color-yellow-2)"],
  ["red", "var(--osechi-color-red-2)"],
  ["red.7", "var(--osechi-color-red-7)"],
  ["#fa8072", "#fa8072"],
  ["--own-colour", "--own-colour"],
])("the colour %s lies behind a mark in the light scheme as %s", (color, expected) => {
  expect(markColorIn("light", color, theme)).toBe(expected);
});

test.each(["monochrome", "byDay", "byNight"])(
  "code on %s, which is black or white in a scheme, has a text that contrasts with it",
  (color) => {
    expect(codeTextOn(color, theme)).toContain("var(--code-bg)");
  },
);

test.each([undefined, "red", "red.7", "#fa8072", "--own-colour"])(
  "code on %s keeps its own text",
  (color) => {
    expect(codeTextOn(color, theme)).toBeUndefined();
  },
);
