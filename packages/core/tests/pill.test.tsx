import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Pill, type PillProps, PillsInput } from "#/dist/index.js";
import { type Element, partElementOf } from "#/tests/markup.ts";

const partOf = (view: () => JSX.Element, part: string) => partElementOf(renderToString(view), part);

const valueOf = ({ attributes }: Element, name: string) =>
  attributes.find(([given]) => given === name)?.[1];

const pillIn = (view: () => JSX.Element) => partOf(view, "osechi-Pill-root");

test.each<[PillProps["size"] | null, string | undefined]>([
  ["lg", "1.75rem"],
  [40, "2.5rem"],
  ["3em", "3em"],
  [undefined, undefined],
  [null, undefined],
])("a Pill of size %j is %j high", (size, height) => {
  const style = valueOf(
    pillIn(() => <Pill size={size as PillProps["size"]}>Seaweed</Pill>),
    "style",
  );
  expect(style).toEqual(
    height === undefined
      ? undefined
      : expect.stringMatching(new RegExp(`--sx-pill-height:(calc\\()?${height}`)),
  );
});

test("a Pill takes the size and the disabled state of its group, and its own size wins", () => {
  const inGroup = pillIn(() => (
    <Pill.Group disabled size="lg">
      <Pill>Seaweed</Pill>
    </Pill.Group>
  ));
  expect(valueOf(inGroup, "data-size")).toBe("lg");
  expect(valueOf(inGroup, "data-disabled")).toBe(true);
  const own = pillIn(() => (
    <Pill.Group size="lg">
      <Pill size="xs">Seaweed</Pill>
    </Pill.Group>
  ));
  expect(valueOf(own, "data-size")).toBe("xs");
  expect(valueOf(own, "data-disabled")).toBeUndefined();
});

test("a PillsInput gives its pills its size and their contrast look, and its field its disabled state", () => {
  const view = () => (
    <PillsInput disabled size="lg" variant="filled">
      <Pill.Group size="xs">
        <Pill>Seaweed</Pill>
        <PillsInput.Field />
      </Pill.Group>
    </PillsInput>
  );
  expect(valueOf(pillIn(view), "data-size")).toBe("lg");
  expect(valueOf(pillIn(view), "data-variant")).toBe("contrast");
  expect(valueOf(partOf(view, "osechi-PillsInputField-root"), "disabled")).toBe(true);
});
