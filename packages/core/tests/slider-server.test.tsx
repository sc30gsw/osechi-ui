import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Slider } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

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
