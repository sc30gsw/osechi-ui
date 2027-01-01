import { type JSX, renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { Switch, SwitchGroup, type SwitchGroupProps, type SwitchProps } from "#/dist/index.js";
import { elementsOf, type Element, valuesOf } from "#/tests/markup.ts";

function switches(view: () => JSX.Element) {
  return elementsOf(renderToString(view))
    .filter(({ attributes }) =>
      attributes.some(([name, value]) => name === "role" && value === "switch"),
    )
    .map(({ attributes }) => {
      const names = attributes.map(([name]) => name);
      return ["checked", "disabled"].filter((name) => names.includes(name));
    });
}

test("the server turns a switch on by checked, defaultChecked or its group's value", () => {
  expect(
    switches(() => (
      <>
        <Switch />
        <Switch checked />
        <Switch defaultChecked />
        <Switch checked={false} defaultChecked />
        <Switch.Group value={["a"]} maxSelectedValues={1}>
          <Switch value="a" />
          <Switch value="b" checked />
        </Switch.Group>
      </>
    )),
  ).toEqual([[], ["checked"], ["checked"], [], ["checked"], ["disabled"]]);
});

test("the server writes both labels of the track and hides the one of the other state", () => {
  const hiddenIn = (props: Pick<SwitchProps, "checked" | "defaultChecked">) =>
    [
      ...renderToString(() => <Switch onLabel="ON" offLabel="OFF" {...props} />).matchAll(
        /<span[^>]*? hidden[^>]*>(\w+)</g,
      ),
    ].map(([, text]) => text);
  expect(hiddenIn({})).toEqual(["ON"]);
  for (const props of [{ checked: true }, { defaultChecked: true }]) {
    expect(hiddenIn(props)).toEqual(["OFF"]);
  }
});

const inputOf = (props: object): Element => {
  const [input] = elementsOf(renderToString(() => <Switch {...props} />)).filter(
    ({ tag }) => tag === "input",
  );
  return input;
};

test("the server writes the value of a switch as text, and none for a switch that has no value", () => {
  const written = (value: unknown) => valuesOf(inputOf({ value }), "value");
  expect([7, undefined, null].map(written)).toEqual([["7"], [], []]);
});

test("a switch stays a checkbox with the role of a switch, whatever type and role the app gives", () => {
  const given = { type: "radio", role: "button" };
  for (const props of [given, { attributes: { input: given } }]) {
    const input = inputOf(props);
    expect([valuesOf(input, "type"), valuesOf(input, "role")]).toEqual([["checkbox"], ["switch"]]);
  }
});

test("Switch carries Group", () => {
  expect(Switch.Group).toBe(SwitchGroup);
});

test("the types give a Switch's ref an input and refuse its type, role and children, and give a group's onChange the type of its values", () => {
  expectTypeOf<{ ref: (element: HTMLInputElement) => void }>().toExtend<SwitchProps>();
  expectTypeOf<NonNullable<SwitchProps["type"]>>().toBeNever();
  expectTypeOf<NonNullable<SwitchProps["role"]>>().toBeNever();
  expectTypeOf<NonNullable<SwitchProps["children"]>>().toBeNever();
  expectTypeOf<Parameters<NonNullable<SwitchGroupProps<number>["onChange"]>>>().toEqualTypeOf<
    [value: number[]]
  >();
});
