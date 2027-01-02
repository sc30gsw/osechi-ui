import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import * as fc from "fast-check";
import type * as StylesApi from "#/src/styles-api.ts";
import { dist } from "#/tests/built-library.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { classesOf, mergedStyle, objectStyleOf, partsOf, styleOf, stylesOf, varsOf } = (await import(
  join(dist, "styles-api.js")
)) as typeof StylesApi;

const theme = { primaryColor: "grape" } as const;
const props = { variant: "light" };

test("a record of parts is taken as it is, and a function of the theme and the props gives the record", () => {
  expect(partsOf({ root: "a", label: "b" }, theme, props)).toStrictEqual({ root: "a", label: "b" });
  expect(
    partsOf(
      (given: typeof theme, of: typeof props) => ({ root: `${given.primaryColor}-${of.variant}` }),
      theme,
      props,
    ),
  ).toStrictEqual({ root: "grape-light" });
});

test("parts that are not a record, given or returned, are none", () => {
  for (const given of [undefined, null, "root", 5, ["root"], () => "root", () => undefined]) {
    expect(partsOf(given, theme, props)).toStrictEqual({});
  }
});

test("a part's classes keep each class value, and drop a value that is not one", () => {
  expect(
    classesOf(
      () => ({
        root: ["a", { b: true, c: undefined }, [false, 0]],
        label: { d: "yes" },
        input: { e: true, f: "yes" },
        body: ["g", () => "h"],
        inner: () => "e",
        section: null,
      }),
      theme,
      props,
    ),
  ).toStrictEqual({ root: ["a", { b: true, c: undefined }, [false, 0]], section: null });
});

test("a part's styles keep their present declarations, and styles that are not a record are none", () => {
  expect(stylesOf({ color: "red", background: undefined, "--x": "1" })).toStrictEqual({
    color: "red",
    "--x": "1",
  });
  for (const entry of [undefined, null, "color: red", 5, [{ color: "red" }]]) {
    expect(stylesOf(entry)).toStrictEqual({});
  }
});

test("vars gives each part the custom properties with a string value, from a function alone", () => {
  expect(
    varsOf(
      (given: typeof theme) => ({
        root: { "--a": given.primaryColor, "--b": undefined, color: "red", "--c": 5 },
        label: { "--d": "1rem" },
        inner: "--e",
      }),
      theme,
      props,
    ),
  ).toStrictEqual({ root: { "--a": "grape" }, label: { "--d": "1rem" }, inner: {} });
  expect(varsOf({ root: { "--a": "1" } }, theme, props)).toStrictEqual({});
  expect(varsOf(() => null, theme, props)).toStrictEqual({});
});

test("style as a list writes a property given again after the properties that follow its first write", () => {
  const style = styleOf(
    [{ "padding-left": "4px" }, { padding: "8px" }, { "padding-left": "12px" }],
    theme,
  );

  expect(Object.entries(style ?? {})).toStrictEqual([
    ["padding", "8px"],
    ["padding-left", "12px"],
  ]);
});

test("style takes an object, a string, a function of the theme, and a list of those nested to any depth, a later declaration winning", () => {
  expect(styleOf({ color: "red" }, theme)).toStrictEqual({ color: "red" });
  expect(styleOf("color: red", theme)).toBe("color: red");
  expect(styleOf((given: typeof theme) => ({ color: given.primaryColor }), theme)).toStrictEqual({
    color: "grape",
  });
  expect(
    styleOf(
      [
        { color: "red", background: "red" },
        [(given: typeof theme) => ({ background: given.primaryColor })],
        { margin: undefined },
      ],
      theme,
    ),
  ).toStrictEqual({ color: "red", background: "grape" });
  expect(
    styleOf(
      [{ color: "red", margin: "1px" }, "background: blue; color: green", { margin: 0 }],
      theme,
    ),
  ).toBe("color:red;margin:1px;background: blue; color: green;margin:0");
});

test("no style, an empty list and a value that is none of the forms write nothing", () => {
  for (const given of [undefined, null, [], 5, true, () => 5, [null, 7]]) {
    expect(styleOf(given, theme)).toBeUndefined();
  }
});

test("styles merge with no piece for one left undefined, and drop a value that is", () => {
  expect(mergedStyle([undefined, "color:red"])).toBe("color:red");
  expect(mergedStyle(["color:red", undefined])).toBe("color:red");
  expect(mergedStyle([{ color: "red" }, undefined, { margin: 0 }])).toStrictEqual({
    color: "red",
    margin: 0,
  });
  for (const nothing of [undefined, null]) {
    const style = Object({ color: nothing });
    expect(mergedStyle([style, "margin:0"])).toBe("margin:0");
  }
  expect(mergedStyle([undefined, undefined])).toBeUndefined();
});

test("a string read as an object keeps an empty custom property, and drops any other property with no value", () => {
  expect(objectStyleOf("--a:; COLOR:; Margin: 1px; --B: 2")).toStrictEqual({
    "--a": " ",
    margin: "1px",
    "--B": "2",
  });
});

test("no value of any shape throws", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.anything(), (given) => {
      partsOf(given, theme, props);
      classesOf(() => given, theme, props);
      varsOf(() => given, theme, props);
      stylesOf(given);
      styleOf(given, theme);
    }),
  );
});
