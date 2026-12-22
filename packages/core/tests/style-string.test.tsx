import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import type * as CssSyntax from "#/src/css-syntax.ts";
import type * as Headless from "#/src/headless.ts";
import type * as StylesApi from "#/src/styles-api.ts";
import { dist } from "#/tests/built-library.ts";

const { bindSlot } = (await import(join(dist, "headless.js"))) as typeof Headless;
const { isWritable, withoutImportantOn } = (await import(
  join(dist, "css-syntax.js")
)) as typeof CssSyntax;
const { objectStyleOf, styleOf } = (await import(join(dist, "styles-api.js"))) as typeof StylesApi;

const theme = { primaryColor: "grape" } as const;

test("bindSlot keeps the placement and custom properties of a behaviour style that is a string", () => {
  const bound = bindSlot({ style: { color: "red" } }, {}, () => ({
    style: "position:fixed;--x:1",
  }));
  expect(bound.style).toEqual({ color: "red", position: "fixed", "--x": "1" });
});

test("a consumer style string that ends inside a comment keeps the behaviour's placement", () => {
  const bound = bindSlot({ style: "color:red /*" }, {}, () => ({
    style: { position: "absolute", top: "1px" },
  }));
  expect(bound.style).toBe("color:red /**/;position:absolute;top:1px");
});

test.each([
  ["a declaration per semicolon", "color: red; margin: 0", { color: "red", margin: "0" }],
  [
    "a semicolon inside quotes or parentheses",
    `content: ";"; background: url(a;b)`,
    {
      content: `";"`,
      background: "url(a;b)",
    },
  ],
  ["a comment, closed or not", "/* a */ color: red; /* b", { color: "red" }],
  [
    "a property name in any case, and a custom property as written",
    "COLOR: red; --My-Var: 1",
    {
      color: "red",
      "--My-Var": "1",
    },
  ],
  ["a later declaration over an earlier one", "color: red; color: blue", { color: "blue" }],
  ["no declaration from a part without a name or a value", "color; : red; margin:", {}],
  ["the value of a declaration marked important", "color: red !important", { color: "red" }],
  [
    "an escaped space at the end of a value",
    "font-family: a\\ ; color: red",
    { "font-family": "a\\ ", color: "red" },
  ],
  [
    "a custom property with an empty value, as a space",
    "--on: ; color: red",
    { "--on": " ", color: "red" },
  ],
  [
    "an escaped exclamation before important, kept as text",
    "font-family: a\\!important; color: red",
    { "font-family": "a\\!important", color: "red" },
  ],
  [
    "a custom property whose name holds an escaped space",
    "--x\\ : 1; color: red",
    { "--x ": "1", color: "red" },
  ],
  [
    "a custom property whose name holds a hex escape",
    "--\\78: 1; color: red",
    { "--x": "1", color: "red" },
  ],
  [
    "an at-keyword important after an exclamation, kept as text",
    "color: red !@important",
    { color: "red !@important" },
  ],
  [
    "a comment in a property name, read as the name without it",
    "color/*x*/: rgb(1, 2, 3)",
    { color: "rgb(1, 2, 3)" },
  ],
  [
    "a comment between two parts of a property name, which is no declaration",
    "col/*x*/or: rgb(1, 2, 3)",
    {},
  ],
  [
    "a comment between two parts of a custom property name, which is no declaration",
    "--fo/*x*/o: 1; color: rgb(1, 2, 3)",
    { color: "rgb(1, 2, 3)" },
  ],
  [
    "a hex escape, then a comment, then the rest of a property name, which is no declaration",
    "\\63/*x*/olor: rgb(1, 2, 3)",
    {},
  ],
  [
    "a hex escape whose following space joins the rest of the name",
    "\\63 olor: rgb(1, 2, 3)",
    { color: "rgb(1, 2, 3)" },
  ],
  [
    "a mismatched closer, which keeps the semicolon inside the open bracket",
    "--x: {a]; color: rgb(1, 2, 3); --y: 1}",
    { "--x": "{a]; color: rgb(1, 2, 3); --y: 1}" },
  ],
  [
    "a later declaration whose value is only a comment, which keeps the earlier value",
    "color: red; color: /* placeholder */",
    { color: "red" },
  ],
  [
    "a later declaration whose value is a comment and important, which keeps the earlier value",
    "color: red; color: /* placeholder */ !important",
    { color: "red" },
  ],
  [
    "an at-keyword property name, which is no declaration",
    "color: red; @color: blue",
    { color: "red" },
  ],
  [
    "a custom property whose value is only a comment, as a space",
    "--on: /* placeholder */; color: red",
    { "--on": " ", color: "red" },
  ],
])(
  "a style string is read as an object for a part whose behaviour writes its style: %s",
  (_, given, read) => {
    expect(objectStyleOf(given)).toStrictEqual(read);
  },
);

test.each([
  ["a declaration per semicolon", "color: red; margin: 0", "color: red; margin: 0;display:none"],
  [
    "a semicolon inside quotes or parentheses",
    `content: ";"; background: url(a;b)`,
    `content: ";"; background: url(a;b);display:none`,
  ],
  [
    "a comment, closed or not",
    "/* a */ color: red; /* b",
    "/* a */ color: red; /* b*/;display:none",
  ],
  ["a comment between two values", "margin: 1px/**/2px", "margin: 1px/**/2px;display:none"],
  ["a property given twice", "color: red; color: blue", "color: red; color: blue;display:none"],
  [
    "no declaration from a part without a name or a value",
    "color; : red; margin:",
    "color; : red; margin:;display:none",
  ],
  [
    "a custom property with an empty value",
    "--on: ; --gap:; color: red",
    "--on: ; --gap:; color: red;display:none",
  ],
  ["the important mark", "color: red !important", "color: red !important;display:none"],
  ["a quote left open", `content: "a`, `content: "a";display:none`],
  ["a parenthesis left open", "color: rgb(1, 2, 3", "color: rgb(1, 2, 3);display:none"],
  [
    "a url that holds a comment opener",
    "background-image: url(http://a.test/*.png); color: red",
    "background-image: url(http://a.test/*.png); color: red;display:none",
  ],
  ["a url left open", "background-image: url(a.png", "background-image: url(a.png);display:none"],
  ["a function whose name ends in url", "--x: curl(a(b)", "--x: curl(a(b));display:none"],
  [
    "a function whose name ends in url, with a quote",
    '--x: curl(a"b)',
    '--x: curl(a"b)");display:none',
  ],
  [
    "an escaped semicolon",
    "font-family: a\\;b; color: red",
    "font-family: a\\;b; color: red;display:none",
  ],
  ["a backslash at the end", "color: red\\", "color: red;display:none"],
  [
    "an escaped space at the end of a value",
    "font-family: a\\ ; color: red",
    "font-family: a\\ ; color: red;display:none",
  ],
  [
    "an escaped space at the end of a property name",
    "--a\\ : 1; color: red",
    "--a\\ : 1; color: red;display:none",
  ],
  ["an escaped tab at the end of a value", "color: a\\\t", "color: a\\\t;display:none"],
  [
    "an escaped backslash before a space at the end of a value",
    "font-family: a\\\\ ; color: red",
    "font-family: a\\\\ ; color: red;display:none",
  ],
  ["a semicolon inside braces", "--x: {a; b}; color: red", "--x: {a; b}; color: red;display:none"],
  [
    "a semicolon inside square brackets",
    "--x: [a; b]; color: red",
    "--x: [a; b]; color: red;display:none",
  ],
  [
    "brackets left open, closed in reverse order",
    "--x: {a; [b; (c",
    "--x: {a; [b; (c)]};display:none",
  ],
  [
    "a closing bracket that closes no open one",
    "--x: (a]; b); color: red",
    "--x: (a]; b); color: red;display:none",
  ],
  [
    "a quote left open at a line break, as a dropped declaration",
    'content: "a\n; color: red',
    'content: "a\n; color: red;display:none',
  ],
  [
    "a hash before url(, which is not a url token",
    "--x: #url(a(b); color: red",
    "--x: #url(a(b); color: red);display:none",
  ],
  [
    "an escaped space in a name before url(, which is not a url token",
    "--x: a\\ url(a(b); color: red",
    "--x: a\\ url(a(b); color: red);display:none",
  ],
  [
    "url spelled with a hex escape, which is a url token",
    "--x: \\75 rl(a(b); color: red",
    "--x: \\75 rl(a(b); color: red;display:none",
  ],
  [
    "a number before url(, which is a dimension and not a url token",
    "--x: 1url(a(b); color: red",
    "--x: 1url(a(b); color: red);display:none",
  ],
  [
    "a NUL before url(, which is a name and not a url token",
    "--x: \0url(a(b); color: red",
    "--x: \0url(a(b); color: red);display:none",
  ],
])("a style string is written as given, one declaration after another: %s", (_, given, written) => {
  expect(styleOf([given, { display: "none" }], theme)).toBe(written);
});

test.each(["a)", "a]", ")", "]", "url(a b)", "url(a(b))", "url(a\u0001b)", "url(a\nb)"])(
  "isWritable refuses %j, which leaves a closer unmatched or a url token bad",
  (value) => {
    expect(isWritable(value)).toBe(false);
  },
);

test.each(["1url([)", "-.5e3url([)", "1url(a(b)"])(
  "isWritable refuses %j, a dimension before a bracket that nothing closes",
  (value) => {
    expect(isWritable(value)).toBe(false);
  },
);

test.each(["1rem", "1url(a)", "url(a.png)", "url(a.png )", 'url("a b")'])(
  "isWritable accepts %j",
  (value) => {
    expect(isWritable(value)).toBe(true);
  },
);

test.each([
  ["display: flex !important", "display:flex"],
  [
    "color: red !important; DISPLAY : grid ! important ; margin: 0",
    "color: red !important;display:grid; margin: 0",
  ],
  ["display: flex; display: grid !important", "display:flex;display:grid"],
  [
    `content: "display: flex !important"; color: red`,
    `content: "display: flex !important"; color: red`,
  ],
])("withoutImportantOn takes the mark off display alone in %s", (given, written) => {
  expect(withoutImportantOn("display", given)).toBe(written);
});
