import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Slider } from "#/dist/index.js";
import { classesOf, declarationsIn, elementsOf, rootElementOf, valuesOf } from "#/tests/markup.ts";

test("the server writes the value on the thumb, the bar and the hidden input, and the label that is always on", () => {
  const markup = renderToString(() => (
    <Slider thumbLabel="Volume" name="volume" max={50} defaultValue={20} labelAlwaysOn />
  ));
  const elements = elementsOf(markup);
  const read = (attribute: string, name: string) =>
    elements.flatMap((element) =>
      valuesOf(element, "class").some((value) => String(value).includes(`osechi-Slider-${name}`))
        ? valuesOf(element, attribute)
        : [],
    );
  expect(read("aria-valuenow", "thumb")).toEqual(["20"]);
  expect(String(read("style", "bar")[0])).toContain("--slider-bar-width:calc(40% + ");
  expect(
    elements.filter(({ tag }) => tag === "input").flatMap((input) => valuesOf(input, "value")),
  ).toEqual(["20"]);
  expect(markup).toMatch(/osechi-Slider-label[^>]*>(?:<!--[^>]*-->)*20/);
});

test("the server writes each mark that is not hidden at its place, filled up to the value, and its label where it has one", () => {
  const markup = renderToString(() => (
    <Slider
      domain={[0, 200]}
      max={200}
      defaultValue={50}
      marks={[
        { value: 50, label: "Low" },
        { value: 100, hidden: true, label: "Hidden" },
        { value: 150, label: "High" },
        { value: 200 },
      ]}
    />
  ));
  const partsOf = (name: string) =>
    elementsOf(markup).filter((element) =>
      valuesOf(element, "class").some((value) =>
        String(value).split(" ").includes(`osechi-Slider-${name}`),
      ),
    );
  const isFilled = (name: string) => partsOf(name).map((mark) => valuesOf(mark, "data-filled"));
  expect(
    partsOf("markWrapper").map(
      (mark) => /--mark-offset:[^;]*/.exec(String(valuesOf(mark, "style")[0]))?.[0],
    ),
  ).toEqual(["--mark-offset:25%", "--mark-offset:75%", "--mark-offset:100%"]);
  expect(isFilled("mark")).toEqual([[true], [], []]);
  expect(isFilled("markLabel")).toEqual([[true], []]);
  expect(["Low", "High", "Hidden"].map((label) => markup.includes(label))).toEqual([
    true,
    true,
    false,
  ]);
});

test.each([
  { says: "inverted", props: { inverted: true, defaultValue: 50 }, filled: [50, 75] },
  {
    says: "after a start point",
    props: { startPointValue: 25, defaultValue: 50 },
    filled: [25, 50],
  },
  {
    says: "before a start point",
    props: { startPointValue: 50, defaultValue: 25 },
    filled: [25, 50],
  },
])("the marks at both ends of the filled part are filled: $says", ({ props, filled }) => {
  const markup = renderToString(() => (
    <Slider marks={[0, 25, 50, 75].map((value) => ({ value, label: `at ${value}` }))} {...props} />
  ));
  const isFilled = elementsOf(markup)
    .filter((element) => classesOf(element).includes("osechi-Slider-mark"))
    .map((mark) => valuesOf(mark, "data-filled").length === 1);
  expect([0, 25, 50, 75].filter((_, index) => isFilled[index])).toEqual(filled);
});

test("the root carries the colours of the color prop also when unstyled, and neither the name nor the value", () => {
  const root = rootElementOf(
    renderToString(() => <Slider unstyled color="#ff0000" name="volume" value={4} />),
  );
  expect(Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]))).toMatchObject({
    "--osechic-color": "#ff0000",
    "--slider-color": "var(--osechic-shade-filled)",
    "--slider-contrast-color": "var(--osechic-shade-contrast)",
  });
  expect([valuesOf(root, "name"), valuesOf(root, "value")]).toEqual([[], []]);
});
