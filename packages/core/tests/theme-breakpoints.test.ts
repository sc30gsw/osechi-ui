import { join } from "node:path";
import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { responsiveCoreVariables } from "#/src/core-variables.ts";
import type * as StylePropTable from "#/src/style-prop-table.ts";
import { builtResolveVariables, builtVariables } from "#/tests/built-library.ts";
import { stylesheet } from "#/tests/built-stylesheet.ts";
import type * as BreakpointStyleSheet from "#/src/breakpoint-style-sheet.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import type * as ThemeBreakpoints from "#/src/theme-breakpoints.ts";

const dist = join(import.meta.dirname, "../dist");
const { breakpointsOf } = (await import(
  join(dist, "theme-breakpoints.js")
)) as typeof ThemeBreakpoints;
const { breakpointStyleSheet } = (await import(
  join(dist, "breakpoint-style-sheet.js")
)) as typeof BreakpointStyleSheet;
const { breakpointRules, libraryBreakpoints, stylePropRules } = (await import(
  join(dist, "style-prop-table.js")
)) as typeof StylePropTable;

const widthRule = /@media [^{]*width[^{]*\{\n[^@]*\n\}/g;

function widthsOf(breakpoints: NonNullable<OsechiTheme["breakpoints"]>) {
  return breakpointsOf({ breakpoints }).widths;
}

test("a theme's breakpoints move every rule by width of the library's stylesheet", () => {
  const shipped = stylePropRules(builtVariables).match(widthRule);
  const moved = breakpointRules(responsiveCoreVariables, libraryBreakpoints).match(widthRule);

  expect(shipped?.length).toBeGreaterThan(0);
  expect(moved).toEqual(shipped);
});

test("a theme's breakpoints are ordered by their widths, and an entry that is no breakpoint changes nothing", () => {
  expect(widthsOf({ md: "500px", tablet: "35em", wide: "100rem", xs: "0em" })).toEqual([
    ["xs", "0em"],
    ["md", "500px"],
    ["tablet", "35em"],
    ["sm", "48em"],
    ["lg", "75em"],
    ["xl", "88em"],
    ["wide", "100rem"],
  ]);
  const refused = {
    base: "10em",
    "40em": "10em",
    1200: "50em",
    "a b": "10em",
    md: "wide",
    sm: "10 em",
    lg: null,
    xl: "10em){}",
    xs: ["10em"],
  };
  expect(breakpointsOf({ breakpoints: refused } as object)).toBe(libraryBreakpoints);
  expect(breakpointsOf({ breakpoints: { md: "62em" } })).toBe(libraryBreakpoints);
});

test("a responsive variable of an extension keeps the classes of its own stylesheet under a theme's breakpoints", () => {
  const { classes } = builtResolveVariables(
    { component: "Probe", rows: { probe: { kind: "raw", responsive: true } } },
    { probe: { base: 1, md: 2 } },
    undefined,
    () => false,
    { breakpoints: { md: "50em" } },
  );
  expect(classes).toEqual(["sx-probe", "sx-probe-md"]);
});

test("two themes with the same breakpoints share their classes, and one with another width does not", () => {
  const [first, same, other] = (["50em", "50em", "51em"] as const).map(
    (md) => breakpointsOf({ breakpoints: { md } }).id,
  );

  expect(first).toBe(same);
  expect(first).not.toBe(other);
});

function hidingByScheme(css: string) {
  const found: string[] = [];
  postcss.parse(css).walkDecls("display", ({ parent, value }) => {
    if (parent instanceof postcss.Rule && /(light|dark)-hidden/.test(parent.selector)) {
      found.push(`${parent.selector} ${value}`);
    }
  });
  return found;
}

test("a theme with its own breakpoints hides by colour scheme as the library's stylesheet does", () => {
  const shipped = hidingByScheme(stylesheet);

  expect(shipped.length).toBeGreaterThan(0);
  expect(
    hidingByScheme(breakpointStyleSheet(breakpointsOf({ breakpoints: { md: "500px" } }))),
  ).toEqual(shipped);
});
