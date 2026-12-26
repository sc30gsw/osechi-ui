import { type JSX, renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { Switch, SwitchGroup, type SwitchGroupProps, type SwitchProps } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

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

test("the server writes the label of the state inside the track", () => {
  const labelled = (props: Pick<SwitchProps, "checked" | "defaultChecked">) =>
    renderToString(() => <Switch onLabel="ON" offLabel="OFF" {...props} />);
  expect(labelled({})).toContain("OFF");
  for (const props of [{ checked: true }, { defaultChecked: true }]) {
    expect(labelled(props)).toContain("ON");
    expect(labelled(props)).not.toContain("OFF");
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
