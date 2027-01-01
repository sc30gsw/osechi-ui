import { beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { found, optionFieldPage } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Autocomplete, Input, Select } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const givesItsSizeToTheClearButton = (Field: typeof Autocomplete | typeof Select) => () => {
  const page = optionFieldPage(() => (
    <Field size="xl" data={["Apple"]} rightSection={<Input.ClearButton />} />
  ));
  expect(found(page.host.querySelector("button")).getAttribute("data-size")).toBe("xl");
};

test(
  "a clear button given as the right section of Select takes the size of the field",
  givesItsSizeToTheClearButton(Select),
);

test(
  "a clear button given as the right section of Autocomplete takes the size of the field",
  givesItsSizeToTheClearButton(Autocomplete),
);

test("a clearable Autocomplete is given a wider section only beside a section of its own", () => {
  const widthWith = (rightSection?: string) =>
    found(
      optionFieldPage(() => (
        <Autocomplete clearable defaultValue="Apple" data={[]} rightSection={rightSection} />
      )).host.querySelector(".osechi-Input-section"),
    ).getBoundingClientRect().width;
  expect(widthWith("R") - widthWith()).toBe(16);
});

test("the section of a Select is wider by the clear button of its size, and only while that stands beside the arrow", () => {
  const widthOf = (props: Library.SelectProps) =>
    found(
      optionFieldPage(() => (
        <Select defaultValue="Apple" data={["Apple"]} {...props} />
      )).host.querySelector(".osechi-Input-section"),
    ).getBoundingClientRect().width;
  const roomAt = (size: string) => widthOf({ size, clearable: true }) - widthOf({ size });
  expect(roomAt("xl")).toBe(38);
  expect(roomAt("50px")).toBe(16);
  expect(widthOf({ clearable: true, clearSectionMode: "clear" })).toBe(widthOf({}));
});
