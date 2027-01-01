import { type JSX, renderToString } from "@solidjs/web";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { Input, NativeSelect, type NativeSelectProps } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

const data = ["Tokyo", { group: "Kansai", items: ["Osaka", "Kyoto"] }];

function chosen(view: () => JSX.Element) {
  return elementsOf(renderToString(view))
    .filter(({ tag, attributes }) => tag === "option" && attributes.some(([n]) => n === "selected"))
    .map((option) => valuesOf(option, "value")[0]);
}

test("the server marks the option of the value or of the defaultValue, the value first, among data and children", () => {
  expect(
    chosen(() => <NativeSelect data={data} />),
    "neither",
  ).toEqual([]);
  expect(
    chosen(() => <NativeSelect data={data} value="Osaka" />),
    "value",
  ).toEqual(["Osaka"]);
  expect(
    chosen(() => <NativeSelect data={data} defaultValue="Kyoto" />),
    "default",
  ).toEqual(["Kyoto"]);
  expect(
    chosen(() => <NativeSelect data={data} value="Osaka" defaultValue="Kyoto" />),
    "both",
  ).toEqual(["Osaka"]);
  expect(
    chosen(() => <NativeSelect data={data} multiple value={["Tokyo", "Kyoto"]} />),
    "multiple",
  ).toEqual(["Tokyo", "Kyoto"]);
  expect(
    chosen(() => (
      <NativeSelect defaultValue="nara">
        <option value="kobe">Kobe</option>
        <option value="nara">Nara</option>
      </NativeSelect>
    )),
    "children",
  ).toEqual(["nara"]);
});

test("the type of NativeSelect takes no pointer, component or renderRoot, and its ref is a select", () => {
  type Taken = keyof NativeSelectProps;
  expectTypeOf<Extract<Taken, "pointer" | "component" | "renderRoot">>().toBeNever();
  expectTypeOf<{ ref: (element: HTMLSelectElement) => void }>().toExtend<NativeSelectProps>();
});

test("the server marks the option of the value or of the defaultValue of an Input with component select, the value first", () => {
  expect(
    chosen(() => (
      <Input<"select"> component="select" defaultValue="nara">
        <option value="kobe">Kobe</option>
        <option value="nara">Nara</option>
      </Input>
    )),
    "default",
  ).toEqual(["nara"]);
  expect(
    chosen(() => (
      <Input<"select"> component="select" value="kobe" defaultValue="nara">
        <option value="kobe">Kobe</option>
        <option value="nara">Nara</option>
      </Input>
    )),
    "both",
  ).toEqual(["kobe"]);
});

test("the chevron of a disabled NativeSelect alone is marked, with an attribute that holds nothing", () => {
  const marks = (disabled: boolean) =>
    elementsOf(renderToString(() => <NativeSelect data={data} disabled={disabled} />))
      .filter(({ tag }) => tag === "svg")
      .map((chevron) => valuesOf(chevron, "data-disabled"));
  expect(marks(true)).toEqual([[""]]);
  expect(marks(false)).toEqual([[]]);
});
