import { beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { found, optionFieldPage } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Autocomplete, Input, Select } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

test.each(["Select", "Autocomplete"] as const)(
  "a clear button given as the right section of %s takes the size of the field",
  (name) => {
    const Field = { Select, Autocomplete }[name];
    const page = optionFieldPage(() => (
      <Field size="xl" data={["Apple"]} rightSection={<Input.ClearButton />} />
    ));
    expect(found(page.host.querySelector("button")).getAttribute("data-size")).toBe("xl");
  },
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
