import { expect, test } from "vite-plus/test";
import { renderBuilt } from "#/tests/built-library.ts";
import { declarationsIn, rootElementOf, valuesOf } from "#/tests/markup.ts";

const writtenStyle = (props: Record<string, unknown>, name = "Box") =>
  declarationsIn(
    valuesOf(rootElementOf(renderBuilt(name, { children: "x", ...props })), "style")[0],
  );

test("the server writes every declaration of a string style, in its order, a repeated property and an important mark included", () => {
  expect(
    writtenStyle({
      style: "width: -webkit-fill-available; width: -moz-available; color: red !important",
    }),
  ).toStrictEqual([
    ["width", "-webkit-fill-available"],
    ["width", "-moz-available"],
    ["color", "red !important"],
  ]);
});

test("the server writes a string style after the part's own declarations", () => {
  expect(
    writtenStyle({
      styles: { root: { padding: "1px", "padding-left": "10px" } },
      style: "padding: 0",
    }),
  ).toStrictEqual([
    ["padding", "1px"],
    ["padding-left", "10px"],
    ["padding", "0"],
  ]);
});

test.each([
  ["Box", {}],
  ["Collapse", { expanded: true }],
] as const)(
  "the server writes a custom property a string style gives an empty value on %s",
  (name, props) => {
    expect(writtenStyle({ ...props, style: "--on: ; color: var(--on) red" }, name)).toContainEqual([
      "--on",
      "",
    ]);
  },
);
