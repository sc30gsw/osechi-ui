import { type JSX, renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { createPinInput, Input, PinInput, type PinInputProps } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

const inputsOf = (view: () => JSX.Element) =>
  elementsOf(renderToString(view)).filter(({ tag }) => tag === "input");

const valuesIn = (view: () => JSX.Element) =>
  inputsOf(view).map((input) => {
    const [value] = valuesOf(input, "value");
    return value === true ? "" : value;
  });

test("the server writes the code in the cells and, joined, in the hidden input, the value over the defaultValue", () => {
  expect(
    valuesIn(() => <PinInput name="code" defaultValue="12" />),
    "defaultValue",
  ).toEqual(["1", "2", "", "", "12"]);
  expect(
    valuesIn(() => <PinInput name="code" value="abcd" defaultValue="12" />),
    "value",
  ).toEqual(["a", "b", "c", "d", "abcd"]);
});

test("the server names each cell, numbers its id after the root's, and marks the first for the focus with autoFocus", () => {
  const cells = inputsOf(() => (
    <PinInput
      id="code"
      autoFocus
      length={2}
      getInputProps={(index) => ({ "aria-label": `Digit ${index + 1}` })}
    />
  ));
  expect(
    cells.map((cell) => [valuesOf(cell, "id")[0], valuesOf(cell, "aria-label")[0]]).slice(0, 2),
  ).toEqual([
    ["code-1", "Digit 1"],
    ["code-2", "Digit 2"],
  ]);
  expect(cells.map(({ attributes }) => attributes.some(([name]) => name === "autofocus"))).toEqual([
    true,
    false,
    false,
  ]);
});

test("in an Input.Wrapper the server names the group by the label it shows", () => {
  const page = elementsOf(
    renderToString(() => (
      <Input.Wrapper label="Code">
        <PinInput />
      </Input.Wrapper>
    )),
  );
  const [label] = page.filter(({ tag }) => tag === "label");
  const group = page.find(({ attributes }) =>
    attributes.some(([name, value]) => name === "role" && value === "group"),
  );
  expect(group && valuesOf(group, "aria-labelledby")).toEqual(valuesOf(label, "id"));
  expect(valuesOf(label, "id")).toHaveLength(1);
});

test("PinInput takes no children, and getInputProps gives no cell a value of its own", () => {
  expectTypeOf<PinInputProps["children"]>().toEqualTypeOf<undefined>();
  type CellProps = ReturnType<NonNullable<PinInputProps["getInputProps"]>>;
  expectTypeOf<CellProps>().not.toHaveProperty("value");
  expectTypeOf<PinInputProps["type"]>().toEqualTypeOf<
    "alphanumeric" | "number" | RegExp | undefined
  >();
});

test("the types of the hidden input take its attributes and refuse a type and a property", () => {
  type HiddenInputProps = NonNullable<PinInputProps["hiddenInputProps"]>;

  expectTypeOf<{ title: string; "data-given": string }>().toExtend<HiddenInputProps>();
  expectTypeOf<Extract<keyof HiddenInputProps, "type" | `prop:${string}`>>().toBeNever();
});

test("a copy of a controller is refused with what to give instead", () => {
  expect(() =>
    renderToString(() => {
      const controller = { ...createPinInput() };
      return <PinInput controller={controller} />;
    }),
  ).toThrow("Give PinInput the controller that createPinInput returned, not a copy of it.");
});
