import { type JSX, renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import {
  CheckIcon,
  Checkbox,
  type CheckboxGroupProps,
  type CheckboxProps,
  CheckboxCard,
  CheckboxGroup,
  CheckboxIndicator,
} from "#/dist/index.js";
import { elementsOf, partElementOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

function boxes(view: () => JSX.Element) {
  return elementsOf(renderToString(view))
    .filter(({ tag, attributes }) =>
      attributes.some(
        ([name, value]) => tag === "input" && name === "type" && value === "checkbox",
      ),
    )
    .map(({ attributes }) => {
      const names = attributes.map(([name]) => name);
      return ["checked", "data-indeterminate", "disabled"].filter((name) => names.includes(name));
    });
}

test("the server ticks a box by checked, defaultChecked or its group's value, and marks a partly checked one", () => {
  expect(
    boxes(() => (
      <>
        <Checkbox />
        <Checkbox checked />
        <Checkbox defaultChecked />
        <Checkbox checked={false} defaultChecked />
        <Checkbox indeterminate />
        <Checkbox.Group value={["a"]} maxSelectedValues={1}>
          <Checkbox value="a" />
          <Checkbox value="b" checked />
        </Checkbox.Group>
      </>
    )),
  ).toEqual([[], ["checked"], ["checked"], [], ["data-indeterminate"], ["checked"], ["disabled"]]);
});

test.each([false, true])(
  "the icon of a box with indeterminate={%s} takes no attribute for it",
  (indeterminate) => {
    const html = renderToString(() => <Checkbox indeterminate={indeterminate} />);
    const icons = html.match(/<(svg|path)[^>]*>/g) ?? [];
    expect(icons).not.toEqual([]);
    expect(icons.filter((icon) => icon.includes("indeterminate"))).toEqual([]);
  },
);

test("Checkbox carries Group, Card and Indicator", () => {
  expect([Checkbox.Group, Checkbox.Card, Checkbox.Indicator]).toEqual([
    CheckboxGroup,
    CheckboxCard,
    CheckboxIndicator,
  ]);
});

test("the types give a Checkbox's ref an input and refuse its type and children, and a group's onChange the type of its values", () => {
  expectTypeOf<{ ref: (element: HTMLInputElement) => void }>().toExtend<CheckboxProps>();
  expectTypeOf<NonNullable<CheckboxProps["type"]>>().toBeNever();
  expectTypeOf<NonNullable<CheckboxProps["children"]>>().toBeNever();
  expectTypeOf<Parameters<NonNullable<CheckboxGroupProps<number>["onChange"]>>>().toEqualTypeOf<
    [value: number[]]
  >();
});

test("the types of a group's hidden input take its attributes and refuse a property", () => {
  type HiddenInputProps = NonNullable<CheckboxGroupProps["hiddenInputProps"]>;

  expectTypeOf<{ title: string; "data-given": string }>().toExtend<HiddenInputProps>();
  expectTypeOf<Extract<keyof HiddenInputProps, `prop:${string}`>>().toBeNever();
});

test("the size of a CheckIcon is its width and its height and no attribute, and none gives it no size", () => {
  const icon = (size: unknown) =>
    rootElementOf(renderToString(() => <CheckIcon {...Object({ size })} />));
  const sized = icon("2em");
  expect(valuesOf(sized, "style")).toEqual(["width:2em;height:2em"]);
  expect(sized.attributes.map(([name]) => name)).not.toContain("size");
  for (const none of [undefined, null]) expect(valuesOf(icon(none), "style")).toEqual([]);
});

test("the indicator of a partly checked card shows as the card does", () => {
  const html = renderToString(() => (
    <Checkbox.Card indeterminate>
      <Checkbox.Indicator />
    </Checkbox.Card>
  ));
  const indicator = partElementOf(html, "osechi-CheckboxIndicator-root");
  expect(valuesOf(indicator, "data-checked")).toEqual([true]);
});

test("the checked prop of a Checkbox marks its root also in a group that does not hold its value", () => {
  const marksOf = (checked: boolean) =>
    valuesOf(
      partElementOf(
        renderToString(() => (
          <CheckboxGroup value={[]}>
            <Checkbox checked={checked} label="Tea" value="tea" />
          </CheckboxGroup>
        )),
        "osechi-Checkbox-root",
      ),
      "data-checked",
    );
  expect(marksOf(false)).toEqual([]);
  expect(marksOf(true)).toEqual([true]);
});
