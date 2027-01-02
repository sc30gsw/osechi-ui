import { type JSX, renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import {
  Radio,
  RadioCard,
  type RadioCardProps,
  RadioGroup,
  type RadioGroupProps,
  RadioIndicator,
  type RadioProps,
} from "#/dist/index.js";
import { elementsOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

function radios(view: () => JSX.Element) {
  return elementsOf(renderToString(view))
    .filter(({ tag, attributes }) =>
      attributes.some(([name, value]) =>
        tag === "input"
          ? name === "type" && value === "radio"
          : name === "role" && value === "radio",
      ),
    )
    .map(({ attributes }) =>
      attributes
        .filter(
          ([name, value]) => name === "checked" || (name === "aria-checked" && value === "true"),
        )
        .map(([name]) => name),
    );
}

test("the server chooses a radio by checked, defaultChecked or its group's value", () => {
  expect(
    radios(() => (
      <>
        <Radio />
        <Radio checked />
        <Radio defaultChecked />
        <Radio checked={false} defaultChecked />
        <Radio.Group defaultValue="a">
          <Radio value="a" />
          <Radio value="b" />
        </Radio.Group>
        <Radio.Group value="d">
          <Radio.Card value="c" />
          <Radio.Card value="d" />
        </Radio.Group>
      </>
    )),
  ).toEqual([[], ["checked"], ["checked"], [], ["checked"], [], [], ["aria-checked"]]);
});

test("the server writes the value of a radio as text, and none for a radio that has no value", () => {
  const written = (props: object) =>
    elementsOf(renderToString(() => <Radio {...props} />))
      .filter(({ tag }) => tag === "input")
      .flatMap((input) => valuesOf(input, "value"));
  expect([7, "", undefined, null].map((value) => written({ value }))).toEqual([
    ["7"],
    [true],
    [],
    [],
  ]);
});

test("an indicator outside a card shows a checked radio only when checked is given", () => {
  const isChecked = (props: { checked?: boolean }) =>
    valuesOf(rootElementOf(renderToString(() => <Radio.Indicator {...props} />)), "data-checked")
      .length === 1;
  expect([{}, { checked: false }, { checked: true }].map(isChecked)).toEqual([false, false, true]);
});

test("the dot of a Radio is the library's circle, or the icon given with the room it fills", () => {
  const dotOf = (icon?: RadioProps["icon"]) =>
    /osechi-Radio-icon[^>]*>(.*?)<\/span>/.exec(renderToString(() => <Radio icon={icon} />))?.[1];
  expect(dotOf()).toMatch(/^<svg[^>]* width="100%" height="100%"[^>]*><circle [^>]*r="2.5"/);
  expect(dotOf((size) => <i data-size={`${size.width} ${size.height}`} />)).toBe(
    '<i data-size="100% 100%"></i>',
  );
});

test("Radio carries Group, Card and Indicator", () => {
  expect([Radio.Group, Radio.Card, Radio.Indicator]).toEqual([
    RadioGroup,
    RadioCard,
    RadioIndicator,
  ]);
});

test("the types give a Radio's ref an input and refuse its type and children, a card's onChange, and give a group's onChange the type of its values", () => {
  expectTypeOf<{ ref: (element: HTMLInputElement) => void }>().toExtend<RadioProps>();
  expectTypeOf<NonNullable<RadioProps["type"]>>().toBeNever();
  expectTypeOf<NonNullable<RadioProps["children"]>>().toBeNever();
  expectTypeOf<NonNullable<RadioCardProps["onChange"]>>().toBeNever();
  expectTypeOf<Parameters<NonNullable<RadioGroupProps<number>["onChange"]>>>().toEqualTypeOf<
    [value: number]
  >();
});
